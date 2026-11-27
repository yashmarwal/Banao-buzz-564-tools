-- ====================================================================
-- GAME ROOMS: play again in the same room, and a seed for each game's board.
-- Every game begins with a `start` entry. It now carries a seed (rolled here, so everyone gets the same one), and the
-- snakes & ladders board is picked from it. Once a game has finished, anyone sitting in the room can start another:
-- the log goes on (the new start takes the next number), so the finished game stays in the log untouched.
-- ====================================================================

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
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload)
  VALUES (r.id, 0, NULL, 'start', jsonb_build_object('seed', floor(random() * 1000000000)::INT));
  RETURN cloud.room_view(r, v_uid);
END;
$$;

-- Play again: once the game in a room has finished, anyone sitting in the room can start a new one.
CREATE OR REPLACE FUNCTION public.restart_room(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid  UUID := cloud.uid();
  r      public.cloud_rooms;
  v_next INT;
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
  IF (SELECT count(*) FROM public.cloud_room_players WHERE room_id = r.id) < cloud.limit_of('room_min_players') THEN
    PERFORM cloud.fail('not_ready');
  END IF;
  SELECT coalesce(max(seq), -1) + 1 INTO v_next FROM public.cloud_room_moves WHERE room_id = r.id;
  IF v_next > cloud.limit_of('room_max_moves') THEN
    PERFORM cloud.fail('full');
  END IF;
  UPDATE public.cloud_rooms SET status = 'playing', expires_at = now() + make_interval(hours => cloud.limit_of('room_hours')) WHERE id = r.id RETURNING * INTO r;
  INSERT INTO public.cloud_room_moves (room_id, seq, seat, kind, payload)
  VALUES (r.id, v_next, NULL, 'start', jsonb_build_object('seed', floor(random() * 1000000000)::INT));
  RETURN cloud.room_view(r, v_uid);
END;
$$;
-- A DO block, not a SELECT: a SELECT of a void function shows a stray "expose" result table in the SQL editor.
DO $$ BEGIN PERFORM cloud.expose('public.restart_room(text)'::regprocedure); END $$;
