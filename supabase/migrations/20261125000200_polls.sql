-- ====================================================================
-- POLLS: one question, 2 to 6 options, one vote per person (changeable until closed).
-- Results are shown to the owner and to people who voted; nobody sees who voted for what.
-- Polls are deleted after 7 days.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES
  ('polls_total', 3),
  ('poll_votes', 500),
  ('poll_options_min', 2),
  ('poll_options_max', 6),
  ('poll_question_chars', 140),
  ('poll_option_chars', 60),
  ('poll_days', 7)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.cloud_polls (
  id         TEXT PRIMARY KEY DEFAULT cloud.new_id(8),
  owner      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question   TEXT NOT NULL,
  options    JSONB NOT NULL,
  status     TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days'
);
CREATE INDEX IF NOT EXISTS cloud_polls_owner_idx ON public.cloud_polls (owner);

CREATE TABLE IF NOT EXISTS public.cloud_poll_votes (
  poll_id      TEXT NOT NULL REFERENCES public.cloud_polls(id) ON DELETE CASCADE,
  voter        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  option_index INT NOT NULL CHECK (option_index >= 0),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, voter)
);
CREATE INDEX IF NOT EXISTS cloud_poll_votes_voter_idx ON public.cloud_poll_votes (voter);

ALTER TABLE public.cloud_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_poll_votes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cloud_polls, public.cloud_poll_votes FROM PUBLIC, anon, authenticated;

INSERT INTO cloud.expiring (tbl) VALUES ('public.cloud_polls'::regclass) ON CONFLICT DO NOTHING;
INSERT INTO cloud.owned (tbl, owner_col) VALUES
  ('public.cloud_polls'::regclass, 'owner'),
  ('public.cloud_poll_votes'::regclass, 'voter')
ON CONFLICT DO NOTHING;

-- { counts: [n per option], total }
CREATE OR REPLACE FUNCTION cloud.poll_results(p_id TEXT, p_options INT)
RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'counts', (SELECT jsonb_agg(coalesce(c.n, 0) ORDER BY g.i)
               FROM generate_series(0, p_options - 1) AS g(i)
               LEFT JOIN (SELECT option_index, count(*)::int AS n FROM public.cloud_poll_votes WHERE poll_id = p_id GROUP BY option_index) c
                 ON c.option_index = g.i),
    'total', (SELECT count(*)::int FROM public.cloud_poll_votes WHERE poll_id = p_id)
  )
$$;

-- What one person is allowed to see of a poll.
CREATE OR REPLACE FUNCTION cloud.poll_view(p public.cloud_polls, p_viewer UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE AS $$
DECLARE
  v_mine INT;
  v_voted BOOLEAN;
BEGIN
  SELECT option_index INTO v_mine FROM public.cloud_poll_votes WHERE poll_id = p.id AND voter = p_viewer;
  v_voted := FOUND;
  RETURN jsonb_build_object(
    'id', p.id, 'question', p.question, 'options', p.options, 'status', p.status,
    'is_owner', p.owner = p_viewer, 'expires_at', p.expires_at,
    'my_vote', CASE WHEN v_voted THEN to_jsonb(v_mine) ELSE 'null'::jsonb END,
    'results', CASE WHEN p.owner = p_viewer OR v_voted OR p.status = 'closed'
                    THEN cloud.poll_results(p.id, jsonb_array_length(p.options))
                    ELSE 'null'::jsonb END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.create_poll(p_question TEXT, p_options JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid      UUID := cloud.uid();
  v_question TEXT := btrim(coalesce(p_question, ''));
  v_clean    JSONB := '[]'::jsonb;
  v_seen     TEXT[] := ARRAY[]::TEXT[];
  v_item     JSONB;
  v_text     TEXT;
  v_id       TEXT;
BEGIN
  IF v_question = '' OR char_length(v_question) > cloud.limit_of('poll_question_chars') THEN
    PERFORM cloud.fail('invalid', 'poll_question');
  END IF;
  IF jsonb_typeof(p_options) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_options) < cloud.limit_of('poll_options_min')
     OR jsonb_array_length(p_options) > cloud.limit_of('poll_options_max') THEN
    PERFORM cloud.fail('invalid', 'poll_options');
  END IF;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_options) LOOP
    IF jsonb_typeof(v_item) IS DISTINCT FROM 'string' THEN
      PERFORM cloud.fail('invalid', 'poll_option');
    END IF;
    v_text := btrim(v_item #>> '{}');
    IF v_text = '' OR char_length(v_text) > cloud.limit_of('poll_option_chars') OR lower(v_text) = ANY (v_seen) THEN
      PERFORM cloud.fail('invalid', 'poll_option');
    END IF;
    v_seen := v_seen || lower(v_text);
    v_clean := v_clean || to_jsonb(v_text);
  END LOOP;

  IF (SELECT count(*) FROM public.cloud_polls WHERE owner = v_uid AND expires_at > now()) >= cloud.limit_of('polls_total') THEN
    PERFORM cloud.fail('limit_reached', 'polls');
  END IF;

  INSERT INTO public.cloud_polls (owner, question, options) VALUES (v_uid, v_question, v_clean) RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_poll(p_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  p     public.cloud_polls;
BEGIN
  SELECT * INTO p FROM public.cloud_polls WHERE id = p_id AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  RETURN cloud.poll_view(p, v_uid);
END;
$$;

-- Vote, or change your vote. Returns the poll as you may now see it.
CREATE OR REPLACE FUNCTION public.vote(p_id TEXT, p_option INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  p     public.cloud_polls;
  v_had BOOLEAN;
BEGIN
  SELECT * INTO p FROM public.cloud_polls WHERE id = p_id AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF p.status <> 'open' THEN
    PERFORM cloud.fail('closed');
  END IF;
  IF p_option IS NULL OR p_option < 0 OR p_option >= jsonb_array_length(p.options) THEN
    PERFORM cloud.fail('invalid', 'poll_option');
  END IF;
  v_had := EXISTS (SELECT 1 FROM public.cloud_poll_votes WHERE poll_id = p.id AND voter = v_uid);
  IF NOT v_had AND (SELECT count(*) FROM public.cloud_poll_votes WHERE poll_id = p.id) >= cloud.limit_of('poll_votes') THEN
    PERFORM cloud.fail('full');
  END IF;
  INSERT INTO public.cloud_poll_votes (poll_id, voter, option_index) VALUES (p.id, v_uid, p_option)
  ON CONFLICT (poll_id, voter) DO UPDATE SET option_index = EXCLUDED.option_index;
  RETURN cloud.poll_view(p, v_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.close_poll(p_id TEXT, p_closed BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_owner UUID;
BEGIN
  SELECT owner INTO v_owner FROM public.cloud_polls WHERE id = p_id AND expires_at > now();
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  IF v_owner <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  UPDATE public.cloud_polls SET status = CASE WHEN p_closed THEN 'closed' ELSE 'open' END WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_poll(p_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_owner UUID;
BEGIN
  SELECT owner INTO v_owner FROM public.cloud_polls WHERE id = p_id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  IF v_owner <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  DELETE FROM public.cloud_polls WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.my_polls()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'id', p.id, 'question', p.question, 'status', p.status, 'created_at', p.created_at, 'expires_at', p.expires_at,
      'option_count', jsonb_array_length(p.options),
      'total_votes', (SELECT count(*) FROM public.cloud_poll_votes v WHERE v.poll_id = p.id)
    ) ORDER BY p.created_at DESC)
    FROM public.cloud_polls p WHERE p.owner = v_uid AND p.expires_at > now()
  ), '[]'::jsonb);
END;
$$;

SELECT cloud.expose('public.create_poll(text, jsonb)'::regprocedure);
SELECT cloud.expose('public.get_poll(text)'::regprocedure);
SELECT cloud.expose('public.vote(text, integer)'::regprocedure);
SELECT cloud.expose('public.close_poll(text, boolean)'::regprocedure);
SELECT cloud.expose('public.delete_poll(text)'::regprocedure);
SELECT cloud.expose('public.my_polls()'::regprocedure);
