-- ====================================================================
-- FORMS: up to 10 text questions, short answers, one answer per person.
-- The owner sees answers but never who gave them. Forms are deleted after 14 days.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES
  ('forms_total', 3),
  ('form_questions', 10),
  ('form_answers', 100),
  ('form_title_chars', 80),
  ('form_question_chars', 140),
  ('form_short_chars', 100),
  ('form_long_chars', 400),
  ('form_long_words', 50),
  ('form_days', 14)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.cloud_forms (
  id         TEXT PRIMARY KEY DEFAULT cloud.new_id(8),
  owner      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  questions  JSONB NOT NULL,
  status     TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '14 days'
);
CREATE INDEX IF NOT EXISTS cloud_forms_owner_idx ON public.cloud_forms (owner);

CREATE TABLE IF NOT EXISTS public.cloud_form_answers (
  id         BIGSERIAL PRIMARY KEY,
  form_id    TEXT NOT NULL REFERENCES public.cloud_forms(id) ON DELETE CASCADE,
  respondent UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answers    JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (form_id, respondent)
);
CREATE INDEX IF NOT EXISTS cloud_form_answers_respondent_idx ON public.cloud_form_answers (respondent);

ALTER TABLE public.cloud_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_form_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cloud_forms, public.cloud_form_answers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.cloud_form_answers_id_seq FROM PUBLIC, anon, authenticated;

INSERT INTO cloud.expiring (tbl) VALUES ('public.cloud_forms'::regclass) ON CONFLICT DO NOTHING;
INSERT INTO cloud.owned (tbl, owner_col) VALUES
  ('public.cloud_forms'::regclass, 'owner'),
  ('public.cloud_form_answers'::regclass, 'respondent')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION cloud.word_count(p_text TEXT)
RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN btrim(p_text) = '' THEN 0 ELSE cardinality(regexp_split_to_array(btrim(p_text), '\s+')) END
$$;

-- Make a form. Returns { id }.
CREATE OR REPLACE FUNCTION public.create_form(p_title TEXT, p_questions JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid   UUID := cloud.uid();
  v_title TEXT := btrim(coalesce(p_title, ''));
  v_clean JSONB := '[]'::jsonb;
  v_item  JSONB;
  v_text  TEXT;
  v_kind  TEXT;
  v_id    TEXT;
BEGIN
  IF char_length(v_title) < 1 OR char_length(v_title) > cloud.limit_of('form_title_chars') THEN
    PERFORM cloud.fail('invalid', 'title');
  END IF;
  IF jsonb_typeof(p_questions) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_questions) < 1
     OR jsonb_array_length(p_questions) > cloud.limit_of('form_questions') THEN
    PERFORM cloud.fail('invalid', 'questions');
  END IF;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_questions) LOOP
    IF jsonb_typeof(v_item) IS DISTINCT FROM 'object' OR jsonb_typeof(v_item -> 'q') IS DISTINCT FROM 'string' THEN
      PERFORM cloud.fail('invalid', 'question');
    END IF;
    v_text := btrim(v_item ->> 'q');
    v_kind := v_item ->> 'kind';
    IF v_text = '' OR char_length(v_text) > cloud.limit_of('form_question_chars') OR v_kind NOT IN ('short', 'long') THEN
      PERFORM cloud.fail('invalid', 'question');
    END IF;
    v_clean := v_clean || jsonb_build_array(jsonb_build_object('q', v_text, 'kind', v_kind));
  END LOOP;

  IF (SELECT count(*) FROM public.cloud_forms WHERE owner = v_uid AND expires_at > now()) >= cloud.limit_of('forms_total') THEN
    PERFORM cloud.fail('limit_reached', 'forms');
  END IF;

  INSERT INTO public.cloud_forms (owner, title, questions) VALUES (v_uid, v_title, v_clean) RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id);
END;
$$;

-- Read a form. Anyone signed in may read it; only the owner is told how many have answered.
CREATE OR REPLACE FUNCTION public.get_form(p_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  f     public.cloud_forms;
  out   JSONB;
BEGIN
  SELECT * INTO f FROM public.cloud_forms WHERE id = p_id AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  out := jsonb_build_object(
    'id', f.id, 'title', f.title, 'questions', f.questions, 'status', f.status,
    'is_owner', f.owner = v_uid, 'expires_at', f.expires_at,
    'answered', EXISTS (SELECT 1 FROM public.cloud_form_answers a WHERE a.form_id = f.id AND a.respondent = v_uid)
  );
  IF f.owner = v_uid THEN
    out := out || jsonb_build_object('answer_count', (SELECT count(*) FROM public.cloud_form_answers a WHERE a.form_id = f.id));
  END IF;
  RETURN out;
END;
$$;

-- Give answers (one list, one entry per question). One answer per person, none from the owner.
CREATE OR REPLACE FUNCTION public.submit_form_answers(p_id TEXT, p_answers JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid   UUID := cloud.uid();
  f       public.cloud_forms;
  v_clean JSONB := '[]'::jsonb;
  v_i     INT;
  v_val   JSONB;
  v_text  TEXT;
  v_kind  TEXT;
BEGIN
  SELECT * INTO f FROM public.cloud_forms WHERE id = p_id AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF f.owner = v_uid THEN
    PERFORM cloud.fail('own_form');
  END IF;
  IF f.status <> 'open' THEN
    PERFORM cloud.fail('closed');
  END IF;
  IF jsonb_typeof(p_answers) IS DISTINCT FROM 'array' OR jsonb_array_length(p_answers) <> jsonb_array_length(f.questions) THEN
    PERFORM cloud.fail('invalid', 'answers');
  END IF;
  FOR v_i IN 0 .. jsonb_array_length(f.questions) - 1 LOOP
    v_val := p_answers -> v_i;
    v_kind := f.questions -> v_i ->> 'kind';
    IF jsonb_typeof(v_val) IS DISTINCT FROM 'string' THEN
      PERFORM cloud.fail('invalid', 'answer');
    END IF;
    v_text := btrim(v_val #>> '{}');
    IF v_text = '' THEN
      PERFORM cloud.fail('invalid', 'answer');
    END IF;
    IF v_kind = 'short' AND char_length(v_text) > cloud.limit_of('form_short_chars') THEN
      PERFORM cloud.fail('invalid', 'answer');
    END IF;
    IF v_kind = 'long' AND (char_length(v_text) > cloud.limit_of('form_long_chars') OR cloud.word_count(v_text) > cloud.limit_of('form_long_words')) THEN
      PERFORM cloud.fail('invalid', 'answer');
    END IF;
    v_clean := v_clean || to_jsonb(v_text);
  END LOOP;

  IF (SELECT count(*) FROM public.cloud_form_answers WHERE form_id = f.id) >= cloud.limit_of('form_answers') THEN
    PERFORM cloud.fail('full');
  END IF;

  BEGIN
    INSERT INTO public.cloud_form_answers (form_id, respondent, answers) VALUES (f.id, v_uid, v_clean);
  EXCEPTION WHEN unique_violation THEN
    PERFORM cloud.fail('already_done');
  END;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- The owner reads every answer. Nothing here says who gave which.
CREATE OR REPLACE FUNCTION public.get_form_answers(p_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  f     public.cloud_forms;
BEGIN
  SELECT * INTO f FROM public.cloud_forms WHERE id = p_id AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF f.owner <> v_uid THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  RETURN jsonb_build_object(
    'id', f.id, 'title', f.title, 'questions', f.questions, 'status', f.status, 'expires_at', f.expires_at,
    'answers', coalesce((
      SELECT jsonb_agg(jsonb_build_object('n', t.n, 'at', t.created_at, 'a', t.answers) ORDER BY t.n)
      FROM (SELECT row_number() OVER (ORDER BY created_at, id) AS n, created_at, answers FROM public.cloud_form_answers WHERE form_id = f.id) t
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.close_form(p_id TEXT, p_closed BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_owner UUID;
BEGIN
  SELECT owner INTO v_owner FROM public.cloud_forms WHERE id = p_id AND expires_at > now();
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  IF v_owner <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  UPDATE public.cloud_forms SET status = CASE WHEN p_closed THEN 'closed' ELSE 'open' END WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_form(p_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_owner UUID;
BEGIN
  SELECT owner INTO v_owner FROM public.cloud_forms WHERE id = p_id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  IF v_owner <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  DELETE FROM public.cloud_forms WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.my_forms()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'id', f.id, 'title', f.title, 'status', f.status, 'created_at', f.created_at, 'expires_at', f.expires_at,
      'question_count', jsonb_array_length(f.questions),
      'answer_count', (SELECT count(*) FROM public.cloud_form_answers a WHERE a.form_id = f.id)
    ) ORDER BY f.created_at DESC)
    FROM public.cloud_forms f WHERE f.owner = v_uid AND f.expires_at > now()
  ), '[]'::jsonb);
END;
$$;

SELECT cloud.expose('public.create_form(text, jsonb)'::regprocedure);
SELECT cloud.expose('public.get_form(text)'::regprocedure);
SELECT cloud.expose('public.submit_form_answers(text, jsonb)'::regprocedure);
SELECT cloud.expose('public.get_form_answers(text)'::regprocedure);
SELECT cloud.expose('public.close_form(text, boolean)'::regprocedure);
SELECT cloud.expose('public.delete_form(text)'::regprocedure);
SELECT cloud.expose('public.my_forms()'::regprocedure);
