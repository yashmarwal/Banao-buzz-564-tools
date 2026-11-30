-- ====================================================================
-- GAME ROOMS: who is still in the room. A finished game keeps its players seated, so "Play again" must check that they
-- are still there. Every read of a room's log counts as being present; a player not seen for a while has left.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES ('room_away_seconds', 120)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

ALTER TABLE public.cloud_room_players ADD COLUMN IF NOT EXISTS last_seen TIMESTAMPTZ NOT NULL DEFAULT now();

-- Everything after a given number, for the people in the room. Also says which seats are present right now.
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
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id AND user_id = v_uid;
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

-- Play again: once the game in a room has finished, a rematch needs every player to still be in the room.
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
  UPDATE public.cloud_room_players SET last_seen = now() WHERE room_id = r.id AND user_id = v_uid;
  IF EXISTS (
    SELECT 1 FROM public.cloud_room_players
    WHERE room_id = r.id AND last_seen <= now() - make_interval(secs => cloud.limit_of('room_away_seconds'))
  ) THEN
    PERFORM cloud.fail('away');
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
