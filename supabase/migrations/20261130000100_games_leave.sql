-- ====================================================================
-- GAME ROOMS: leaving in the middle of a game.
-- A player who leaves is written into the game's log as a `leave` entry, so every browser removes the same pieces the
-- same way. The game carries on with the people who are still there. A player who has left cannot rejoin that game.
-- A room ends as soon as nobody is left in it. A rematch takes only the people still there.
-- ====================================================================

-- The number of the latest start entry: everything before it belongs to an earlier game.
CREATE OR REPLACE FUNCTION cloud.game_start_seq(p_room TEXT)
RETURNS INT LANGUAGE sql STABLE AS $$
  SELECT coalesce(max(seq), 0) FROM public.cloud_room_moves WHERE room_id = p_room AND kind = 'start'
$$;

-- The seats that have left the game being played (a leave entry since its start).
CREATE OR REPLACE FUNCTION cloud.left_seats(p_room TEXT)
RETURNS INT[] LANGUAGE sql STABLE AS $$
  SELECT coalesce(array_agg(DISTINCT m.seat ORDER BY m.seat), '{}'::INT[])
  FROM public.cloud_room_moves m
  WHERE m.room_id = p_room AND m.kind = 'leave' AND m.seq >= cloud.game_start_seq(p_room)
$$;

-- A room in play ends when nobody who is still in it has been seen recently. Null means every room.
CREATE OR REPLACE FUNCTION cloud.end_empty_rooms(p_room TEXT DEFAULT NULL)
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE
  n INT;
BEGIN
  UPDATE public.cloud_rooms r SET status = 'finished'
  WHERE r.status = 'playing' AND (p_room IS NULL OR r.id = p_room)
    AND NOT EXISTS (
      SELECT 1 FROM public.cloud_room_players p
      WHERE p.room_id = r.id
        AND p.last_seen > now() - make_interval(secs => cloud.limit_of('room_away_seconds'))
        AND NOT (p.seat = ANY (cloud.left_seats(r.id)))
    );
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

-- Once a minute, when pg_cron is on: rooms with nobody left in them end (also checked whenever someone looks at a room).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('banao-end-empty-rooms', '* * * * *', 'select cloud.end_empty_rooms()');
  END IF;
END $$;

-- Reading a room counts as being there. Someone who looks at a lobby is in it.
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
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id AND user_id = v_uid;
  RETURN cloud.room_view(r, v_uid);
END;
$$;

-- Starting a game counts as everyone being there, so nobody is counted as away from the first move.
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
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload)
  VALUES (r.id, 0, NULL, 'start', jsonb_build_object('seed', floor(random() * 1000000000)::INT));
  RETURN cloud.room_view(r, v_uid);
END;
$$;

-- Everything after a given number, for the people in the room. Also says who is still there, and ends the room when
-- nobody is.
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
  PERFORM cloud.end_empty_rooms(r.id); -- nobody left in it (before this reader counts as there): the room ends now
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id AND user_id = v_uid;
  SELECT * INTO r FROM public.cloud_rooms WHERE id = r.id;
  RETURN jsonb_build_object(
    'status', r.status,
    'last_seq', coalesce((SELECT max(seq) FROM public.cloud_room_moves WHERE room_id = r.id), -1),
    'present', coalesce((
      SELECT jsonb_agg(p.seat ORDER BY p.seat) FROM public.cloud_room_players p
      WHERE p.room_id = r.id AND p.last_seen > now() - make_interval(secs => cloud.limit_of('room_away_seconds'))
    ), '[]'::jsonb),
    'moves', coalesce((
      SELECT jsonb_agg(jsonb_build_object('seq', m.seq, 'seat', m.seat, 'kind', m.kind, 'payload', m.payload) ORDER BY m.seq)
      FROM public.cloud_room_moves m WHERE m.room_id = r.id AND m.seq > coalesce(p_after, -1)
    ), '[]'::jsonb)
  );
END;
$$;

-- Leave a game in progress. A player can leave themselves; anyone in the room can remove a player who has been away
-- for a while. The leave goes into the log, so every browser takes out the same pieces.
CREATE OR REPLACE FUNCTION public.leave_game(p_code TEXT, p_seq INT, p_seat INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid     UUID := cloud.uid();
  r         public.cloud_rooms;
  v_mine    INT;
  v_target  UUID;
  v_seen    TIMESTAMPTZ;
  v_remain  INT;
BEGIN
  r := cloud.room_for_entry(p_code, p_seq, v_uid);
  SELECT seat INTO v_mine FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid;
  SELECT user_id, last_seen INTO v_target, v_seen FROM public.cloud_room_players WHERE room_id = r.id AND seat = p_seat;
  IF NOT FOUND THEN
    PERFORM cloud.fail('invalid', 'seat');
  END IF;
  IF p_seat IS DISTINCT FROM v_mine AND v_seen > now() - make_interval(secs => cloud.limit_of('room_away_seconds')) THEN
    PERFORM cloud.fail('forbidden'); -- someone who is still there cannot be taken out of the game
  END IF;
  IF p_seat = ANY (cloud.left_seats(r.id)) THEN
    PERFORM cloud.fail('already_done');
  END IF;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload) VALUES (r.id, p_seq, p_seat, 'leave', '{}'::jsonb);
  SELECT count(*) INTO v_remain FROM public.cloud_room_players p
  WHERE p.room_id = r.id AND NOT (p.seat = ANY (cloud.left_seats(r.id)));
  IF v_remain = 0 THEN
    UPDATE public.cloud_rooms SET status = 'finished' WHERE id = r.id;
  END IF;
  RETURN jsonb_build_object('seq', p_seq);
END;
$$;

-- Play again: once a game is over, the people still in the room start the next one. Those who have left, or have
-- been away for a while, are taken out of the room; the seats close up.
CREATE OR REPLACE FUNCTION public.restart_room(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid  UUID := cloud.uid();
  r      public.cloud_rooms;
  v_next INT;
  v_here INT;
BEGIN
  SELECT * INTO r FROM public.cloud_rooms WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_room_players WHERE room_id = r.id AND user_id = v_uid) THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  IF r.status <> 'finished' THEN
    PERFORM cloud.fail('not_over');
  END IF;
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id AND user_id = v_uid;
  SELECT count(*) INTO v_here FROM public.cloud_room_players p
  WHERE p.room_id = r.id AND p.last_seen > now() - make_interval(secs => cloud.limit_of('room_away_seconds'))
    AND NOT (p.seat = ANY (cloud.left_seats(r.id)));
  IF v_here < cloud.limit_of('room_min_players') THEN
    PERFORM cloud.fail('away');
  END IF;
  DELETE FROM public.cloud_room_players p
  WHERE p.room_id = r.id
    AND (p.seat = ANY (cloud.left_seats(r.id)) OR p.last_seen <= now() - make_interval(secs => cloud.limit_of('room_away_seconds')));
  UPDATE public.cloud_room_players p SET seat = s.new_seat
  FROM (SELECT user_id, (row_number() OVER (ORDER BY seat) - 1)::INT AS new_seat FROM public.cloud_room_players WHERE room_id = r.id) s
  WHERE p.room_id = r.id AND p.user_id = s.user_id;
  SELECT coalesce(max(seq), -1) + 1 INTO v_next FROM public.cloud_room_moves WHERE room_id = r.id;
  IF v_next > cloud.limit_of('room_max_moves') THEN
    PERFORM cloud.fail('full');
  END IF;
  UPDATE public.cloud_rooms SET status = 'playing', expires_at = now() + make_interval(hours => cloud.limit_of('room_hours')) WHERE id = r.id RETURNING * INTO r;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload)
  VALUES (r.id, v_next, NULL, 'start', jsonb_build_object('seed', floor(random() * 1000000000)::INT));
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id;
  RETURN cloud.room_view(r, v_uid);
END;
$$;
DO $$ BEGIN PERFORM cloud.expose('public.leave_game(text, integer, integer)'::regprocedure); END $$;
