-- ====================================================================
-- GAME ROOMS: tic-tac-toe, snakes & ladders, ludo, chess.
-- A room has players in seats and an append-only log of entries (moves, dice rolls, resign, draw offers). The database
-- keeps the order strict and rolls the dice itself; the rules of each game live in the app, and every browser replays
-- the same log with the same rules, so an illegal or out-of-turn entry is ignored by everyone.
-- A room is deleted a day after its last move.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES
  ('rooms_hosted', 1),
  ('room_hours', 24),
  ('room_max_moves', 2000),
  ('room_payload_chars', 1000),
  ('room_name_chars', 30),
  ('room_min_players', 2)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.cloud_rooms (
  id          TEXT PRIMARY KEY DEFAULT cloud.new_id(6),
  host        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game        TEXT NOT NULL CHECK (game IN ('tictactoe', 'snakes', 'ludo', 'chess')),
  max_players INT NOT NULL CHECK (max_players BETWEEN 2 AND 4),
  status      TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '24 hours'
);
CREATE INDEX IF NOT EXISTS cloud_rooms_host_idx ON public.cloud_rooms (host);

CREATE TABLE IF NOT EXISTS public.cloud_room_players (
  room_id   TEXT NOT NULL REFERENCES public.cloud_rooms(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seat      INT NOT NULL CHECK (seat BETWEEN 0 AND 3),
  name      TEXT NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id),
  CONSTRAINT cloud_room_seat_unique UNIQUE (room_id, seat) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX IF NOT EXISTS cloud_room_players_user_idx ON public.cloud_room_players (user_id);

CREATE TABLE IF NOT EXISTS public.cloud_room_moves (
  room_id    TEXT NOT NULL REFERENCES public.cloud_rooms(id) ON DELETE CASCADE,
  seq        INT NOT NULL CHECK (seq >= 0),
  seat       INT,
  kind       TEXT NOT NULL,
  payload    JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, seq)
);

ALTER TABLE public.cloud_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_room_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_room_moves ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cloud_rooms, public.cloud_room_players, public.cloud_room_moves FROM PUBLIC, anon, authenticated;

INSERT INTO cloud.expiring (tbl) VALUES ('public.cloud_rooms'::regclass) ON CONFLICT DO NOTHING;
INSERT INTO cloud.owned (tbl, owner_col) VALUES
  ('public.cloud_rooms'::regclass, 'host'),
  ('public.cloud_room_players'::regclass, 'user_id')
ON CONFLICT DO NOTHING;

-- A fair die: bytes that would favour low faces are thrown away (252 is the largest multiple of 6 below 256).
CREATE OR REPLACE FUNCTION cloud.roll6()
RETURNS INT LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  b INT;
BEGIN
  LOOP
    b := get_byte(decode(replace(gen_random_uuid()::TEXT, '-', ''), 'hex'), 0);
    EXIT WHEN b < 252;
  END LOOP;
  RETURN 1 + (b % 6);
END;
$$;

-- What a person may see of a room: no account ids anywhere, just seats and the names people chose.
CREATE OR REPLACE FUNCTION cloud.room_view(r public.cloud_rooms, p_viewer UUID)
RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'code', r.id, 'game', r.game, 'status', r.status, 'max_players', r.max_players,
    'is_host', r.host = p_viewer,
    'my_seat', (SELECT seat FROM public.cloud_room_players WHERE room_id = r.id AND user_id = p_viewer),
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object('seat', seat, 'name', name) ORDER BY seat) FROM public.cloud_room_players WHERE room_id = r.id), '[]'::jsonb)
  )
$$;

CREATE OR REPLACE FUNCTION cloud.clean_player_name(p_name TEXT)
RETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v TEXT := btrim(coalesce(p_name, ''));
BEGIN
  IF v = '' OR char_length(v) > cloud.limit_of('room_name_chars') THEN
    PERFORM cloud.fail('invalid', 'name');
  END IF;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_room(p_game TEXT, p_max INT, p_name TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid  UUID := cloud.uid();
  v_name TEXT := cloud.clean_player_name(p_name);
  v_id   TEXT;
  v_try  INT := 0;
BEGIN
  IF p_game IS NULL OR p_game NOT IN ('tictactoe', 'snakes', 'ludo', 'chess') THEN
    PERFORM cloud.fail('invalid', 'game');
  END IF;
  IF p_max IS NULL OR (p_game IN ('tictactoe', 'chess') AND p_max <> 2) OR (p_game IN ('snakes', 'ludo') AND p_max NOT BETWEEN 2 AND 4) THEN
    PERFORM cloud.fail('invalid', 'players');
  END IF;
  IF (SELECT count(*) FROM public.cloud_rooms WHERE host = v_uid AND status <> 'finished' AND expires_at > now()) >= cloud.limit_of('rooms_hosted') THEN
    PERFORM cloud.fail('limit_reached', 'rooms');
  END IF;
  LOOP
    v_try := v_try + 1;
    BEGIN
      INSERT INTO public.cloud_rooms (host, game, max_players) VALUES (v_uid, p_game, p_max) RETURNING id INTO v_id;
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      IF v_try >= 5 THEN RAISE; END IF;
    END;
  END LOOP;
  INSERT INTO public.cloud_room_players (room_id, user_id, seat, name) VALUES (v_id, v_uid, 0, v_name);
  RETURN jsonb_build_object('code', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_room(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  r     public.cloud_rooms;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid) AND r.status <> 'waiting' THEN
    PERFORM cloud.fail('started');
  END IF;
  RETURN cloud.room_view(r, v_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.join_room(p_code TEXT, p_name TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  r     public.cloud_rooms;
  v_n   INT;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF EXISTS (SELECT 1 FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid) THEN
    RETURN cloud.room_view(r, v_uid);
  END IF;
  IF r.status <> 'waiting' THEN
    PERFORM cloud.fail('started');
  END IF;
  SELECT count(*) INTO v_n FROM public.cloud_room_players WHERE room_id = r.id;
  IF v_n >= r.max_players THEN
    PERFORM cloud.fail('full');
  END IF;
  INSERT INTO public.cloud_room_players (room_id, user_id, seat, name) VALUES (r.id, v_uid, v_n, cloud.clean_player_name(p_name));
  RETURN cloud.room_view(r, v_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_room(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid  UUID := cloud.uid();
  r      public.cloud_rooms;
  v_seat INT;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  SELECT seat INTO v_seat FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid;
  IF NOT FOUND OR r.host = v_uid OR r.status <> 'waiting' THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  DELETE FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid;
  UPDATE public.cloud_room_players SET seat = seat - 1 WHERE room_id = r.id AND seat > v_seat; -- seats close up (the constraint is checked at the end)
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.start_room(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  r     public.cloud_rooms;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF r.host <> v_uid THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  IF r.status <> 'waiting' THEN
    PERFORM cloud.fail('started');
  END IF;
  IF (SELECT count(*) FROM public.cloud_room_players WHERE room_id = r.id) < cloud.limit_of('room_min_players') THEN
    PERFORM cloud.fail('not_ready');
  END IF;
  UPDATE public.cloud_rooms SET status = 'playing', expires_at = now() + make_interval(hours => cloud.limit_of('room_hours')) WHERE id = r.id RETURNING * INTO r;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind) VALUES (r.id, 0, NULL, 'start');
  RETURN cloud.room_view(r, v_uid);
END;
$$;

-- Everything after a given number, for the people in the room. This is what the screens ask every second or two.
CREATE OR REPLACE FUNCTION public.get_moves(p_code TEXT, p_after INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  r     public.cloud_rooms;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid) THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  RETURN jsonb_build_object(
    'status', r.status,
    'last_seq', coalesce((SELECT max(seq) FROM public.cloud_room_moves WHERE room_id = r.id), -1),
    'moves', coalesce((
      SELECT jsonb_agg(jsonb_build_object('seq', m.seq, 'seat', m.seat, 'kind', m.kind, 'payload', m.payload) ORDER BY m.seq)
      FROM public.cloud_room_moves m WHERE m.room_id = r.id AND m.seq > coalesce(p_after, -1)
    ), '[]'::jsonb)
  );
END;
$$;

-- Shared checks for adding an entry: a player in a playing room, and the next number in line. Returns the room.
CREATE OR REPLACE FUNCTION cloud.room_for_entry(p_code TEXT, p_seq INT, p_uid UUID)
RETURNS public.cloud_rooms LANGUAGE plpgsql AS $$
DECLARE
  r      public.cloud_rooms;
  v_last INT;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_room_players WHERE room_id = r.id AND user_id = p_uid) THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  IF r.status = 'waiting' THEN
    PERFORM cloud.fail('not_started');
  END IF;
  IF r.status = 'finished' THEN
    PERFORM cloud.fail('closed');
  END IF;
  SELECT coalesce(max(seq), -1) INTO v_last FROM public.cloud_room_moves WHERE room_id = r.id;
  IF p_seq IS DISTINCT FROM v_last + 1 THEN
    PERFORM cloud.fail('bad_seq');
  END IF;
  IF p_seq > cloud.limit_of('room_max_moves') THEN
    PERFORM cloud.fail('full');
  END IF;
  RETURN r;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_move(p_code TEXT, p_seq INT, p_kind TEXT, p_payload JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  r     public.cloud_rooms;
  v_seat INT;
BEGIN
  IF p_kind IS NULL OR p_kind NOT IN ('move', 'resign', 'offer_draw', 'accept_draw', 'end') THEN
    PERFORM cloud.fail('invalid', 'kind');
  END IF;
  IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object' OR char_length(p_payload::TEXT) > cloud.limit_of('room_payload_chars') THEN
    PERFORM cloud.fail('invalid', 'payload');
  END IF;
  r := cloud.room_for_entry(p_code, p_seq, v_uid);
  SELECT seat INTO v_seat FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload) VALUES (r.id, p_seq, v_seat, p_kind, p_payload);
  UPDATE public.cloud_rooms
     SET expires_at = now() + make_interval(hours => cloud.limit_of('room_hours')),
         status = CASE WHEN p_kind = 'end' THEN 'finished' ELSE status END
   WHERE id = r.id;
  RETURN jsonb_build_object('seq', p_seq);
END;
$$;

-- The database rolls the die, so nobody can choose their number. The games decide whose roll counts.
CREATE OR REPLACE FUNCTION public.roll_dice(p_code TEXT, p_seq INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  r     public.cloud_rooms;
  v_seat INT;
  v_val INT := cloud.roll6();
BEGIN
  r := cloud.room_for_entry(p_code, p_seq, v_uid);
  SELECT seat INTO v_seat FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload) VALUES (r.id, p_seq, v_seat, 'roll', jsonb_build_object('v', v_val));
  UPDATE public.cloud_rooms SET expires_at = now() + make_interval(hours => cloud.limit_of('room_hours')) WHERE id = r.id;
  RETURN jsonb_build_object('seq', p_seq, 'v', v_val);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_room(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_host UUID;
  v_id TEXT := lower(btrim(coalesce(p_code, '')));
BEGIN
  SELECT host INTO v_host FROM public.cloud_rooms WHERE id = v_id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  IF v_host <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  DELETE FROM public.cloud_rooms WHERE id = v_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.my_rooms()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'code', r.id, 'game', r.game, 'status', r.status, 'is_host', r.host = v_uid,
      'players', (SELECT count(*) FROM public.cloud_room_players p WHERE p.room_id = r.id)
    ) ORDER BY r.created_at DESC)
    FROM public.cloud_rooms r
    WHERE r.expires_at > now() AND EXISTS (SELECT 1 FROM public.cloud_room_players m WHERE m.room_id = r.id AND m.user_id = v_uid)
  ), '[]'::jsonb);
END;
$$;

SELECT cloud.expose('public.create_room(text, integer, text)'::regprocedure);
SELECT cloud.expose('public.get_room(text)'::regprocedure);
SELECT cloud.expose('public.join_room(text, text)'::regprocedure);
SELECT cloud.expose('public.leave_room(text)'::regprocedure);
SELECT cloud.expose('public.start_room(text)'::regprocedure);
SELECT cloud.expose('public.get_moves(text, integer)'::regprocedure);
SELECT cloud.expose('public.submit_move(text, integer, text, jsonb)'::regprocedure);
SELECT cloud.expose('public.roll_dice(text, integer)'::regprocedure);
SELECT cloud.expose('public.delete_room(text)'::regprocedure);
SELECT cloud.expose('public.my_rooms()'::regprocedure);
