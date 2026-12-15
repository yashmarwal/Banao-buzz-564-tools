-- Banao Buzz: everything the database needs, in one paste. Generated from supabase/migrations by scripts/build-supabase-setup.mjs.
-- Safe to run again: every statement is written to be repeatable.

-- ==================================================================
-- 20261119000000_init_schema.sql
-- ==================================================================
-- ====================================================================
-- BANAO BUZZ 564: UNIFIED AUTHORITATIVE SUPABASE DATABASE SCHEMA
-- Strict Data Minimization & Concurrency-Safe Atomic Telemetry Counter
-- 100% Client-Side Privacy: 0 File/Payload Retention
-- ====================================================================

-- 1. PROFILES TABLE (Mirrors Supabase Auth Users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  theme_preference TEXT DEFAULT 'light' CHECK (theme_preference IN ('dark', 'light', 'system')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, NOW())
);

-- 2. USER FEATURE USAGE TELEMETRY TABLE
-- Tracks ONLY tool identifier, category, and execution counter for "Most Used Tools"
-- STRICT GUARANTEE: Never stores inputs, files, outputs, or session content.
CREATE TABLE IF NOT EXISTS public.user_feature_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tool_id VARCHAR(120) NOT NULL,
  category_id VARCHAR(120) NOT NULL DEFAULT 'general',
  usage_count BIGINT NOT NULL DEFAULT 1 CHECK (usage_count >= 0),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, NOW()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, NOW()),
  CONSTRAINT user_tool_unique UNIQUE (user_id, tool_id)
);

-- 3. HIGH-PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_user_feature_usage_user_id ON public.user_feature_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_user_feature_usage_counts ON public.user_feature_usage(user_id, usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_user_feature_usage_recent ON public.user_feature_usage(user_id, last_used_at DESC);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_feature_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own feature usage" ON public.user_feature_usage;
CREATE POLICY "Users can view own feature usage" ON public.user_feature_usage FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own feature usage" ON public.user_feature_usage;
CREATE POLICY "Users can insert own feature usage" ON public.user_feature_usage FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own feature usage" ON public.user_feature_usage;
CREATE POLICY "Users can update own feature usage" ON public.user_feature_usage FOR UPDATE USING (auth.uid() = user_id);

-- 5. COMPATIBILITY VIEW (Zero Breaking Changes for tool_slug queries)
CREATE OR REPLACE VIEW public.user_tool_usage AS
  SELECT
    id,
    user_id,
    tool_id AS tool_slug,
    usage_count,
    last_used_at
  FROM public.user_feature_usage;

-- 6. AUTOMATIC PROFILE PROVISIONING TRIGGER (On New Auth Sign-Up)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 7. ATOMIC USAGE INCREMENT RPC (Overloaded Signatures for 100% Backwards Compatibility)
-- Signature 1: (p_tool_id varchar, p_category_id varchar)
CREATE OR REPLACE FUNCTION public.increment_tool_usage(
  p_tool_id VARCHAR,
  p_category_id VARCHAR DEFAULT 'general'
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_new_count BIGINT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.user_feature_usage (user_id, tool_id, category_id, usage_count, last_used_at)
  VALUES (v_uid, p_tool_id, COALESCE(p_category_id, 'general'), 1, timezone('utc'::text, NOW()))
  ON CONFLICT (user_id, tool_id)
  DO UPDATE SET
    usage_count = public.user_feature_usage.usage_count + 1,
    last_used_at = timezone('utc'::text, NOW())
  RETURNING usage_count INTO v_new_count;

  RETURN v_new_count;
END;
$$;

-- Signature 2: (p_tool_slug text, p_delta bigint)
CREATE OR REPLACE FUNCTION public.increment_tool_usage(
  p_tool_slug TEXT,
  p_delta BIGINT DEFAULT 1
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_new_count BIGINT;
  v_delta BIGINT := GREATEST(1, COALESCE(p_delta, 1));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.user_feature_usage (user_id, tool_id, category_id, usage_count, last_used_at)
  VALUES (v_uid, p_tool_slug, 'general', v_delta, timezone('utc'::text, NOW()))
  ON CONFLICT (user_id, tool_id)
  DO UPDATE SET
    usage_count = public.user_feature_usage.usage_count + v_delta,
    last_used_at = timezone('utc'::text, NOW())
  RETURNING usage_count INTO v_new_count;

  RETURN v_new_count;
END;
$$;

-- ==================================================================
-- 20261120000000_phase5_unified_auth_telemetry.sql
-- ==================================================================
-- ====================================================================
-- BANAO BUZZ 564: PHASE 5 UNIFIED AUTH & TELEMETRY MIGRATION
-- Security Invoker View, Own-Row Deletion, Updated_At Triggers,
-- Strict Tool ID Constraints, and Authenticated-Only RPC Signature
-- ====================================================================

-- 1. UPDATED_AT TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, NOW());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Add updated_at column to user_feature_usage if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_feature_usage'
      AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE public.user_feature_usage
      ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, NOW());
  END IF;
END $$;

DROP TRIGGER IF EXISTS set_user_feature_usage_updated_at ON public.user_feature_usage;
CREATE TRIGGER set_user_feature_usage_updated_at
  BEFORE UPDATE ON public.user_feature_usage
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. CHECK CONSTRAINT ON TOOL_ID LENGTH & FORMAT
ALTER TABLE public.user_feature_usage
  DROP CONSTRAINT IF EXISTS check_tool_id_format;

ALTER TABLE public.user_feature_usage
  ADD CONSTRAINT check_tool_id_format
  CHECK (length(tool_id) >= 2 AND length(tool_id) <= 128 AND tool_id ~ '^[a-z0-9-]+$');

-- 3. GDPR COMPLIANT DELETE POLICIES (Users can delete their own rows)
DROP POLICY IF EXISTS "Users can delete own feature usage" ON public.user_feature_usage;
CREATE POLICY "Users can delete own feature usage"
  ON public.user_feature_usage
  FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile"
  ON public.profiles
  FOR DELETE
  USING (auth.uid() = id);

-- 4. SECURITY INVOKER VIEW (Respects the caller's RLS policies)
DROP VIEW IF EXISTS public.user_tool_usage;
CREATE VIEW public.user_tool_usage
WITH (security_invoker = true) AS
  SELECT
    id,
    user_id,
    tool_id AS tool_slug,
    category_id,
    usage_count,
    last_used_at,
    created_at
  FROM public.user_feature_usage;

-- 5. CANONICAL SINGLE ATOMIC USAGE INCREMENT RPC
-- Drop all overloaded legacy signatures
DROP FUNCTION IF EXISTS public.increment_tool_usage(VARCHAR, VARCHAR);
DROP FUNCTION IF EXISTS public.increment_tool_usage(TEXT, BIGINT);
DROP FUNCTION IF EXISTS public.increment_tool_usage(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.increment_tool_usage(TEXT, TEXT, INT);

CREATE OR REPLACE FUNCTION public.increment_tool_usage(
  p_tool_id TEXT,
  p_category_id TEXT DEFAULT 'general',
  p_delta INT DEFAULT 1
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_new_count BIGINT;
  v_delta INT := GREATEST(1, COALESCE(p_delta, 1));
BEGIN
  -- Strict Authentication Check: Anon requests are prohibited
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Valid authenticated session required'
      USING ERRCODE = '42501';
  END IF;

  -- Validate Tool Identifier Format
  IF p_tool_id IS NULL OR length(p_tool_id) < 2 OR length(p_tool_id) > 128 OR p_tool_id !~ '^[a-z0-9-]+$' THEN
    RAISE EXCEPTION 'Invalid tool identifier: %', p_tool_id
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_feature_usage (
    user_id,
    tool_id,
    category_id,
    usage_count,
    last_used_at,
    updated_at
  )
  VALUES (
    v_uid,
    p_tool_id,
    COALESCE(p_category_id, 'general'),
    v_delta,
    timezone('utc'::text, NOW()),
    timezone('utc'::text, NOW())
  )
  ON CONFLICT (user_id, tool_id)
  DO UPDATE SET
    usage_count = public.user_feature_usage.usage_count + v_delta,
    category_id = EXCLUDED.category_id,
    last_used_at = timezone('utc'::text, NOW()),
    updated_at = timezone('utc'::text, NOW())
  RETURNING usage_count INTO v_new_count;

  RETURN v_new_count;
END;
$$;

-- Revoke execute from public and anon; Grant execute strictly to authenticated users
REVOKE ALL ON FUNCTION public.increment_tool_usage(TEXT, TEXT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_tool_usage(TEXT, TEXT, INT) TO authenticated;

-- ==================================================================
-- 20261120000001_security_invoker_usage.sql
-- ==================================================================
-- ====================================================================
-- BANAO BUZZ 564: PHASE 5 IDEMPOTENT SECURITY INVOKER & USAGE MIGRATION
-- Compliant with PostgreSQL 15+ and Supabase best practices.
-- Explicit security_invoker = true on views, RLS policies, and RPC.
-- ====================================================================

-- 1. Ensure security_invoker view for tool usage
DROP VIEW IF EXISTS public.user_tool_usage;
CREATE VIEW public.user_tool_usage
WITH (security_invoker = true) AS
  SELECT
    id,
    user_id,
    tool_id AS tool_slug,
    category_id,
    usage_count,
    last_used_at,
    created_at
  FROM public.user_feature_usage;

-- 2. Grant appropriate access to authenticated users
GRANT SELECT ON public.user_tool_usage TO authenticated;
REVOKE ALL ON public.user_tool_usage FROM anon;

-- 3. Canonical increment_tool_usage RPC with security invoker safety
CREATE OR REPLACE FUNCTION public.increment_tool_usage(
  p_tool_id TEXT,
  p_category_id TEXT DEFAULT 'general',
  p_delta INT DEFAULT 1
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_new_count BIGINT;
  v_delta INT := GREATEST(1, COALESCE(p_delta, 1));
BEGIN
  -- Strict Authentication Check: Anonymous requests stay local
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Valid authenticated session required'
      USING ERRCODE = '42501';
  END IF;

  -- Validate tool_id format
  IF p_tool_id IS NULL OR length(p_tool_id) < 2 OR length(p_tool_id) > 128 OR p_tool_id !~ '^[a-z0-9-]+$' THEN
    RAISE EXCEPTION 'Invalid tool_id format: %', p_tool_id
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_feature_usage (
    user_id,
    tool_id,
    category_id,
    usage_count,
    last_used_at,
    updated_at
  )
  VALUES (
    v_uid,
    p_tool_id,
    COALESCE(p_category_id, 'general'),
    v_delta,
    timezone('utc'::text, NOW()),
    timezone('utc'::text, NOW())
  )
  ON CONFLICT (user_id, tool_id)
  DO UPDATE SET
    usage_count = public.user_feature_usage.usage_count + v_delta,
    category_id = EXCLUDED.category_id,
    last_used_at = timezone('utc'::text, NOW()),
    updated_at = timezone('utc'::text, NOW())
  RETURNING usage_count INTO v_new_count;

  RETURN v_new_count;
END;
$$;

-- Grant execution only to authenticated role
REVOKE EXECUTE ON FUNCTION public.increment_tool_usage(TEXT, TEXT, INT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.increment_tool_usage(TEXT, TEXT, INT) TO authenticated;

-- ==================================================================
-- 20261125000000_cloud_base.sql
-- ==================================================================
-- ====================================================================
-- BANAO BUZZ: CLOUD FEATURES BASE (forms, polls, landing page, trips, games)
-- Everything the browser does goes through the functions in this and the next
-- migrations. Tables are never opened to the browser: row level security is on
-- and there are no policies, so the only way in is a function that checks the rules.
-- Everything that is stored has an end: expired rows are deleted, owners can delete,
-- and deleting an account deletes it all.
-- ====================================================================

CREATE SCHEMA IF NOT EXISTS cloud;
REVOKE ALL ON SCHEMA cloud FROM PUBLIC;

-- Limits live in one table so features register theirs and the app can be checked against it.
CREATE TABLE IF NOT EXISTS cloud.limits (
  name  TEXT PRIMARY KEY,
  value INT NOT NULL CHECK (value >= 0)
);

-- Tables whose rows carry expires_at and are deleted once it has passed.
CREATE TABLE IF NOT EXISTS cloud.expiring (
  tbl REGCLASS PRIMARY KEY
);

-- Tables that belong to a person (owner column), for "delete everything I made".
CREATE TABLE IF NOT EXISTS cloud.owned (
  tbl       REGCLASS PRIMARY KEY,
  owner_col TEXT NOT NULL
);

-- A short error code the screen turns into a friendly sentence, plus an optional detail.
CREATE OR REPLACE FUNCTION cloud.fail(code TEXT, detail TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF detail IS NULL THEN
    RAISE EXCEPTION '%', code USING ERRCODE = 'P0001';
  END IF;
  RAISE EXCEPTION '%', code USING DETAIL = detail, ERRCODE = 'P0001';
END;
$$;

-- The signed-in person, or the error "not_signed_in".
CREATE OR REPLACE FUNCTION cloud.uid()
RETURNS UUID LANGUAGE plpgsql STABLE AS $$
DECLARE
  u UUID := auth.uid();
BEGIN
  IF u IS NULL THEN
    PERFORM cloud.fail('not_signed_in');
  END IF;
  RETURN u;
END;
$$;

CREATE OR REPLACE FUNCTION cloud.limit_of(p_name TEXT)
RETURNS INT LANGUAGE plpgsql STABLE AS $$
DECLARE
  v INT;
BEGIN
  SELECT value INTO v FROM cloud.limits WHERE name = p_name;
  IF v IS NULL THEN
    PERFORM cloud.fail('unknown_limit', p_name);
  END IF;
  RETURN v;
END;
$$;

-- A random code for links and invites: no look-alike characters (no 0 o 1 l i).
CREATE OR REPLACE FUNCTION cloud.new_id(p_len INT DEFAULT 8)
RETURNS TEXT LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  alphabet CONSTANT TEXT := 'abcdefghjkmnpqrstuvwxyz23456789';
  bytes BYTEA := decode(replace(gen_random_uuid()::TEXT || gen_random_uuid()::TEXT, '-', ''), 'hex');
  out TEXT := '';
  i INT;
BEGIN
  FOR i IN 0 .. p_len - 1 LOOP
    out := out || substr(alphabet, (get_byte(bytes, i) % length(alphabet)) + 1, 1);
  END LOOP;
  RETURN out;
END;
$$;

-- Lock a function down: nobody by default, signed-in people, or (when asked) anyone.
CREATE OR REPLACE FUNCTION cloud.expose(fn REGPROCEDURE, p_anonymous BOOLEAN DEFAULT FALSE)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
  EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn);
  IF p_anonymous THEN
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon', fn);
  END IF;
END;
$$;

-- Delete every expired row. Returns how many were deleted.
CREATE OR REPLACE FUNCTION cloud.purge_expired()
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE
  r RECORD;
  n INT;
  total INT := 0;
BEGIN
  FOR r IN SELECT tbl FROM cloud.expiring LOOP
    EXECUTE format('DELETE FROM %s WHERE expires_at < now()', r.tbl);
    GET DIAGNOSTICS n = ROW_COUNT;
    total := total + n;
  END LOOP;
  RETURN total;
END;
$$;

-- Delete everything one person made. Returns how many rows went.
CREATE OR REPLACE FUNCTION cloud.purge_user(p_user UUID)
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE
  r RECORD;
  n INT;
  total INT := 0;
BEGIN
  FOR r IN SELECT tbl, owner_col FROM cloud.owned LOOP
    EXECUTE format('DELETE FROM %s WHERE %I = $1', r.tbl, r.owner_col) USING p_user;
    GET DIAGNOSTICS n = ROW_COUNT;
    total := total + n;
  END LOOP;
  RETURN total;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_my_cloud_data()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN jsonb_build_object('deleted', cloud.purge_user(cloud.uid()));
END;
$$;
SELECT cloud.expose('public.delete_my_cloud_data()'::regprocedure);

-- Run the clean-up every hour, when the pg_cron extension is on (Database > Extensions).
-- It does not stop anything working if it is off: expired data is hidden by every function either way.
CREATE OR REPLACE FUNCTION cloud.schedule_purge()
RETURNS TEXT LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    RETURN 'pg_cron is not enabled: turn it on under Database > Extensions, then run: select cloud.schedule_purge();';
  END IF;
  PERFORM cron.schedule('banao-purge-expired', '7 * * * *', 'select cloud.purge_expired()');
  RETURN 'scheduled: expired data is deleted every hour';
END;
$$;

SELECT cloud.schedule_purge();

-- ==================================================================
-- 20261125000100_forms.sql
-- ==================================================================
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

-- ==================================================================
-- 20261125000200_polls.sql
-- ==================================================================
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

-- ==================================================================
-- 20261125000300_landing.sql
-- ==================================================================
-- ====================================================================
-- LANDING PAGE: one small public page per account (name, words, one picture, contact details).
-- Public by design: anyone can read a LIVE page without an account, and the owner's email and WhatsApp number on it
-- are shown to anyone who opens it. Nothing a visitor types is stored: the contact form only opens their own app.
-- Pages do not expire; they go when the owner hides or deletes them, or deletes the account.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES
  ('landing_name_chars', 60),
  ('landing_tagline_chars', 100),
  ('landing_description_chars', 600),
  ('landing_image_chars', 200000),
  ('landing_slug_min', 3),
  ('landing_slug_max', 30)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.cloud_landings (
  owner       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  tagline     TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image       TEXT,
  email       TEXT,
  whatsapp    TEXT,
  status      TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'hidden')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.cloud_landings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cloud_landings FROM PUBLIC, anon, authenticated;

-- Not expiring (no cloud.expiring row). Owned, so "delete everything I made" removes it.
INSERT INTO cloud.owned (tbl, owner_col) VALUES ('public.cloud_landings'::regclass, 'owner') ON CONFLICT DO NOTHING;

-- Names the site uses for itself. Keep this list in step with RESERVED_SLUGS in apps/web/lib/cloud/landing-rules.ts
-- (a test checks that the two are the same).
CREATE OR REPLACE FUNCTION cloud.reserved_slugs()
RETURNS TEXT[] LANGUAGE sql IMMUTABLE AS $$
  SELECT ARRAY[
    'www', 'app', 'api', 'admin', 'studio', 'tool', 'tools', 'share', 'legal', 'offline', 'play', 'help', 'support',
    'mail', 'email', 'blog', 'static', 'assets', 'cdn', 'status', 'login', 'signin', 'signup', 'logout', 'account',
    'dashboard', 'banao', 'buzz', 'banaobuzz', 'robots', 'sitemap', 'manifest', 'favicon', 'localhost', 'test', 'demo',
    'null', 'undefined', 'root', 'ftp', 'smtp', 'ns1', 'ns2'
  ]
$$;

CREATE OR REPLACE FUNCTION cloud.landing_view(l public.cloud_landings)
RETURNS JSONB LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_object(
    'slug', l.slug, 'name', l.name, 'tagline', l.tagline, 'description', l.description, 'image', l.image,
    'email', l.email, 'whatsapp', l.whatsapp, 'status', l.status, 'updated_at', l.updated_at
  )
$$;

-- Reason a slug cannot be used, or null when it can be.
CREATE OR REPLACE FUNCTION cloud.slug_problem(p_slug TEXT, p_owner UUID)
RETURNS TEXT LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF p_slug !~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$' THEN
    RETURN 'invalid';
  END IF;
  -- The site's own names, and anything that contains our brand or our company's name (banao-sweets, my-banao,
  -- phaseline-labs): nobody can pass as us. The same rule is in apps/web/lib/cloud/landing-rules.ts.
  IF p_slug = ANY (cloud.reserved_slugs()) OR p_slug ~ '(banao|phaseline)' THEN
    RETURN 'reserved';
  END IF;
  IF EXISTS (SELECT 1 FROM public.cloud_landings WHERE slug = p_slug AND owner IS DISTINCT FROM p_owner) THEN
    RETURN 'taken';
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.landing_slug_free(p_slug TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_problem TEXT := cloud.slug_problem(lower(btrim(coalesce(p_slug, ''))), v_uid);
BEGIN
  RETURN jsonb_build_object('free', v_problem IS NULL, 'reason', v_problem);
END;
$$;

-- Make or change my page. Fields: slug, name, tagline, description, email, whatsapp, and (optionally) image.
-- Leaving "image" out keeps the current picture; "image": null removes it. A hidden page stays hidden.
CREATE OR REPLACE FUNCTION public.save_landing(p JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid       UUID := cloud.uid();
  v_slug      TEXT;
  v_name      TEXT;
  v_tagline   TEXT;
  v_desc      TEXT;
  v_email     TEXT;
  v_wa        TEXT;
  v_image     TEXT;
  v_has_image BOOLEAN;
  v_problem   TEXT;
  l           public.cloud_landings;
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN
    PERFORM cloud.fail('invalid', 'page');
  END IF;

  IF jsonb_typeof(p -> 'slug') IS DISTINCT FROM 'string' THEN
    PERFORM cloud.fail('invalid', 'slug');
  END IF;
  v_slug := lower(btrim(p ->> 'slug'));
  v_problem := cloud.slug_problem(v_slug, v_uid);
  IF v_problem = 'invalid' THEN PERFORM cloud.fail('invalid', 'slug'); END IF;
  IF v_problem = 'reserved' THEN PERFORM cloud.fail('slug_reserved'); END IF;
  IF v_problem = 'taken' THEN PERFORM cloud.fail('slug_taken'); END IF;

  v_name := btrim(coalesce(p ->> 'name', ''));
  IF v_name = '' OR char_length(v_name) > cloud.limit_of('landing_name_chars') THEN
    PERFORM cloud.fail('invalid', 'name');
  END IF;
  v_tagline := btrim(coalesce(p ->> 'tagline', ''));
  IF char_length(v_tagline) > cloud.limit_of('landing_tagline_chars') THEN
    PERFORM cloud.fail('invalid', 'tagline');
  END IF;
  v_desc := btrim(coalesce(p ->> 'description', ''));
  IF char_length(v_desc) > cloud.limit_of('landing_description_chars') THEN
    PERFORM cloud.fail('invalid', 'description');
  END IF;

  v_email := nullif(btrim(coalesce(p ->> 'email', '')), '');
  IF v_email IS NOT NULL AND (char_length(v_email) > 254 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$') THEN
    PERFORM cloud.fail('invalid', 'email');
  END IF;
  v_wa := nullif(regexp_replace(coalesce(p ->> 'whatsapp', ''), '[\s+\-()]', '', 'g'), '');
  IF v_wa IS NOT NULL AND v_wa !~ '^[1-9][0-9]{7,14}$' THEN
    PERFORM cloud.fail('invalid', 'whatsapp');
  END IF;
  IF v_email IS NULL AND v_wa IS NULL THEN
    PERFORM cloud.fail('invalid', 'contact');
  END IF;

  v_has_image := p ? 'image';
  IF v_has_image AND jsonb_typeof(p -> 'image') <> 'null' THEN
    IF jsonb_typeof(p -> 'image') <> 'string' THEN
      PERFORM cloud.fail('invalid', 'image');
    END IF;
    v_image := p ->> 'image';
    IF char_length(v_image) > cloud.limit_of('landing_image_chars') OR v_image !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$' THEN
      PERFORM cloud.fail('invalid', 'image');
    END IF;
  END IF;

  BEGIN
    INSERT INTO public.cloud_landings AS c (owner, slug, name, tagline, description, image, email, whatsapp)
    VALUES (v_uid, v_slug, v_name, v_tagline, v_desc, v_image, v_email, v_wa)
    ON CONFLICT (owner) DO UPDATE SET
      slug = EXCLUDED.slug, name = EXCLUDED.name, tagline = EXCLUDED.tagline, description = EXCLUDED.description,
      email = EXCLUDED.email, whatsapp = EXCLUDED.whatsapp,
      image = CASE WHEN v_has_image THEN EXCLUDED.image ELSE c.image END,
      updated_at = now()
    RETURNING c.* INTO l;
  EXCEPTION WHEN unique_violation THEN
    PERFORM cloud.fail('slug_taken');
  END;
  RETURN cloud.landing_view(l);
END;
$$;

CREATE OR REPLACE FUNCTION public.my_landing()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  l     public.cloud_landings;
BEGIN
  SELECT * INTO l FROM public.cloud_landings WHERE owner = v_uid;
  IF NOT FOUND THEN
    RETURN 'null'::jsonb;
  END IF;
  RETURN cloud.landing_view(l);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_landing_live(p_live BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  UPDATE public.cloud_landings SET status = CASE WHEN p_live THEN 'live' ELSE 'hidden' END, updated_at = now() WHERE owner = v_uid;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_landing()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  DELETE FROM public.cloud_landings WHERE owner = v_uid;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- The public read. No account needed. Only a LIVE page, and only the fields a visitor needs: no account id, no dates.
CREATE OR REPLACE FUNCTION public.get_landing(p_slug TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l public.cloud_landings;
BEGIN
  SELECT * INTO l FROM public.cloud_landings WHERE slug = lower(btrim(coalesce(p_slug, ''))) AND status = 'live';
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  RETURN jsonb_build_object(
    'slug', l.slug, 'name', l.name, 'tagline', l.tagline, 'description', l.description,
    'image', l.image, 'email', l.email, 'whatsapp', l.whatsapp
  );
END;
$$;

SELECT cloud.expose('public.landing_slug_free(text)'::regprocedure);
SELECT cloud.expose('public.save_landing(jsonb)'::regprocedure);
SELECT cloud.expose('public.my_landing()'::regprocedure);
SELECT cloud.expose('public.set_landing_live(boolean)'::regprocedure);
SELECT cloud.expose('public.delete_landing()'::regprocedure);
SELECT cloud.expose('public.get_landing(text)'::regprocedure, true);

-- ==================================================================
-- 20261125000400_games.sql
-- ==================================================================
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

-- ==================================================================
-- 20261125000500_trips.sql
-- ==================================================================
-- ====================================================================
-- TRIP PLANNER: one shared trip with a day-by-day plan, a packing list and an expense split.
-- Up to 10 people, invited by a code. Every change keeps the trip for 60 more days; after that it is deleted.
-- Money is kept as whole units (paise or cents). Members can see and change everything; the owner also edits the
-- trip's details and deletes it. People who only have the code see the title and nothing else until they join.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES
  ('trips_total', 2),
  ('trip_members', 10),
  ('trip_days_max', 10),
  ('trip_items_per_day', 15),
  ('trip_packing', 40),
  ('trip_expenses', 30),
  ('trip_title_chars', 80),
  ('trip_destination_chars', 60),
  ('trip_currency_chars', 8),
  ('trip_name_chars', 30),
  ('trip_what_chars', 80),
  ('trip_place_chars', 80),
  ('trip_note_chars', 200),
  ('trip_label_chars', 60),
  ('trip_expense_title_chars', 60),
  ('trip_days_keep', 60)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.cloud_trips (
  id          TEXT PRIMARY KEY DEFAULT cloud.new_id(8),
  owner       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  destination TEXT NOT NULL DEFAULT '',
  start_date  DATE,
  days        INT NOT NULL CHECK (days BETWEEN 1 AND 10),
  currency    TEXT NOT NULL DEFAULT '',
  version     INT NOT NULL DEFAULT 1,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '60 days'
);
CREATE INDEX IF NOT EXISTS cloud_trips_owner_idx ON public.cloud_trips (owner);

CREATE TABLE IF NOT EXISTS public.cloud_trip_members (
  trip_id   TEXT NOT NULL REFERENCES public.cloud_trips(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member    INT NOT NULL,
  name      TEXT NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (trip_id, user_id),
  UNIQUE (trip_id, member)
);
CREATE INDEX IF NOT EXISTS cloud_trip_members_user_idx ON public.cloud_trip_members (user_id);

CREATE TABLE IF NOT EXISTS public.cloud_trip_items (
  id      BIGSERIAL PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES public.cloud_trips(id) ON DELETE CASCADE,
  day     INT NOT NULL,
  at_time TEXT NOT NULL DEFAULT '',
  what    TEXT NOT NULL,
  place   TEXT NOT NULL DEFAULT '',
  note    TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS cloud_trip_items_trip_idx ON public.cloud_trip_items (trip_id);

CREATE TABLE IF NOT EXISTS public.cloud_trip_packing (
  id      BIGSERIAL PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES public.cloud_trips(id) ON DELETE CASCADE,
  label   TEXT NOT NULL,
  done    BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS cloud_trip_packing_trip_idx ON public.cloud_trip_packing (trip_id);

CREATE TABLE IF NOT EXISTS public.cloud_trip_expenses (
  id           BIGSERIAL PRIMARY KEY,
  trip_id      TEXT NOT NULL REFERENCES public.cloud_trips(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  amount       BIGINT NOT NULL CHECK (amount > 0),
  paid_by      INT NOT NULL,
  participants JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS cloud_trip_expenses_trip_idx ON public.cloud_trip_expenses (trip_id);

ALTER TABLE public.cloud_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_trip_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_trip_packing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_trip_expenses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cloud_trips, public.cloud_trip_members, public.cloud_trip_items, public.cloud_trip_packing, public.cloud_trip_expenses FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.cloud_trip_items_id_seq, public.cloud_trip_packing_id_seq, public.cloud_trip_expenses_id_seq FROM PUBLIC, anon, authenticated;

INSERT INTO cloud.expiring (tbl) VALUES ('public.cloud_trips'::regclass) ON CONFLICT DO NOTHING;
INSERT INTO cloud.owned (tbl, owner_col) VALUES
  ('public.cloud_trips'::regclass, 'owner'),
  ('public.cloud_trip_members'::regclass, 'user_id')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------- helpers
-- Every change goes through here: the screens see a new version, and the trip lives another 60 days.
CREATE OR REPLACE FUNCTION cloud.touch_trip(p_id TEXT)
RETURNS VOID LANGUAGE sql AS $$
  UPDATE public.cloud_trips SET version = version + 1, expires_at = now() + make_interval(days => cloud.limit_of('trip_days_keep')) WHERE id = p_id
$$;

-- The trip (locked), for a member. Strangers are "forbidden"; a trip that is gone or expired is "not_found".
CREATE OR REPLACE FUNCTION cloud.trip_for(p_code TEXT, p_uid UUID)
RETURNS public.cloud_trips LANGUAGE plpgsql AS $$
DECLARE
  t public.cloud_trips;
BEGIN
  SELECT * INTO t FROM public.cloud_trips WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_trip_members WHERE trip_id = t.id AND user_id = p_uid) THEN
    PERFORM cloud.fail('forbidden');
  END IF;
  RETURN t;
END;
$$;

CREATE OR REPLACE FUNCTION cloud.trip_text(p_value JSONB, p_key TEXT, p_max INT, p_required BOOLEAN, p_detail TEXT)
RETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v TEXT;
BEGIN
  IF p_value ? p_key AND jsonb_typeof(p_value -> p_key) NOT IN ('string', 'null') THEN
    PERFORM cloud.fail('invalid', p_detail);
  END IF;
  v := btrim(coalesce(p_value ->> p_key, ''));
  IF (p_required AND v = '') OR char_length(v) > p_max THEN
    PERFORM cloud.fail('invalid', p_detail);
  END IF;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION cloud.trip_date(p_text TEXT)
RETURNS DATE LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF p_text IS NULL OR btrim(p_text) = '' THEN
    RETURN NULL;
  END IF;
  IF btrim(p_text) !~ '^\d{4}-\d{2}-\d{2}$' THEN
    PERFORM cloud.fail('invalid', 'date');
  END IF;
  BEGIN
    RETURN btrim(p_text)::DATE;
  EXCEPTION WHEN OTHERS THEN
    PERFORM cloud.fail('invalid', 'date');
  END;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION cloud.trip_full(t public.cloud_trips, p_uid UUID)
RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'is_member', true, 'code', t.id, 'title', t.title, 'destination', t.destination, 'start_date', t.start_date,
    'days', t.days, 'currency', t.currency, 'version', t.version, 'expires_at', t.expires_at,
    'is_owner', t.owner = p_uid,
    'my_member', (SELECT member FROM public.cloud_trip_members WHERE trip_id = t.id AND user_id = p_uid),
    'members', coalesce((SELECT jsonb_agg(jsonb_build_object('member', member, 'name', name) ORDER BY member) FROM public.cloud_trip_members WHERE trip_id = t.id), '[]'::jsonb),
    'items', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'day', day, 'time', at_time, 'what', what, 'place', place, 'note', note) ORDER BY day, (at_time = ''), at_time, id) FROM public.cloud_trip_items WHERE trip_id = t.id), '[]'::jsonb),
    'packing', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'label', label, 'done', done) ORDER BY id) FROM public.cloud_trip_packing WHERE trip_id = t.id), '[]'::jsonb),
    'expenses', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'title', title, 'amount', amount, 'paid_by', paid_by, 'participants', participants) ORDER BY id) FROM public.cloud_trip_expenses WHERE trip_id = t.id), '[]'::jsonb)
  )
$$;

-- ---------------------------------------------------------------- trips
CREATE OR REPLACE FUNCTION public.create_trip(p_title TEXT, p_destination TEXT, p_start TEXT, p_days INT, p_currency TEXT, p_name TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid   UUID := cloud.uid();
  v_title TEXT := btrim(coalesce(p_title, ''));
  v_dest  TEXT := btrim(coalesce(p_destination, ''));
  v_cur   TEXT := btrim(coalesce(p_currency, ''));
  v_name  TEXT := btrim(coalesce(p_name, ''));
  v_date  DATE := cloud.trip_date(p_start);
  v_id    TEXT;
BEGIN
  IF v_title = '' OR char_length(v_title) > cloud.limit_of('trip_title_chars') THEN PERFORM cloud.fail('invalid', 'title'); END IF;
  IF p_days IS NULL OR p_days < 1 OR p_days > cloud.limit_of('trip_days_max') THEN PERFORM cloud.fail('invalid', 'days'); END IF;
  IF char_length(v_dest) > cloud.limit_of('trip_destination_chars') THEN PERFORM cloud.fail('invalid', 'destination'); END IF;
  IF char_length(v_cur) > cloud.limit_of('trip_currency_chars') THEN PERFORM cloud.fail('invalid', 'currency'); END IF;
  IF v_name = '' OR char_length(v_name) > cloud.limit_of('trip_name_chars') THEN PERFORM cloud.fail('invalid', 'name'); END IF;
  IF (SELECT count(*) FROM public.cloud_trips WHERE owner = v_uid AND expires_at > now()) >= cloud.limit_of('trips_total') THEN
    PERFORM cloud.fail('limit_reached', 'trips');
  END IF;
  INSERT INTO public.cloud_trips (owner, title, destination, start_date, days, currency) VALUES (v_uid, v_title, v_dest, v_date, p_days, v_cur) RETURNING id INTO v_id;
  INSERT INTO public.cloud_trip_members (trip_id, user_id, member, name) VALUES (v_id, v_uid, 0, v_name);
  RETURN jsonb_build_object('code', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_trip(p_code TEXT, p_since INT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips;
BEGIN
  SELECT * INTO t FROM public.cloud_trips WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now();
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_trip_members WHERE trip_id = t.id AND user_id = v_uid) THEN
    RETURN jsonb_build_object(
      'is_member', false, 'title', t.title, 'destination', t.destination, 'days', t.days,
      'member_count', (SELECT count(*) FROM public.cloud_trip_members WHERE trip_id = t.id),
      'full', (SELECT count(*) FROM public.cloud_trip_members WHERE trip_id = t.id) >= cloud.limit_of('trip_members')
    );
  END IF;
  IF p_since IS NOT DISTINCT FROM t.version THEN
    RETURN jsonb_build_object('unchanged', true, 'version', t.version);
  END IF;
  RETURN cloud.trip_full(t, v_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.join_trip(p_code TEXT, p_name TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid  UUID := cloud.uid();
  t      public.cloud_trips;
  v_name TEXT := btrim(coalesce(p_name, ''));
BEGIN
  SELECT * INTO t FROM public.cloud_trips WHERE id = lower(btrim(coalesce(p_code, ''))) AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cloud_trip_members WHERE trip_id = t.id AND user_id = v_uid) THEN
    IF v_name = '' OR char_length(v_name) > cloud.limit_of('trip_name_chars') THEN PERFORM cloud.fail('invalid', 'name'); END IF;
    IF (SELECT count(*) FROM public.cloud_trip_members WHERE trip_id = t.id) >= cloud.limit_of('trip_members') THEN
      PERFORM cloud.fail('full');
    END IF;
    INSERT INTO public.cloud_trip_members (trip_id, user_id, member, name)
    VALUES (t.id, v_uid, (SELECT coalesce(max(member), -1) + 1 FROM public.cloud_trip_members WHERE trip_id = t.id), v_name);
    PERFORM cloud.touch_trip(t.id);
    SELECT * INTO t FROM public.cloud_trips WHERE id = t.id;
  END IF;
  RETURN cloud.trip_full(t, v_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_trip(p_code TEXT, p JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips;
  v_days INT;
BEGIN
  t := cloud.trip_for(p_code, v_uid);
  IF t.owner <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN PERFORM cloud.fail('invalid', 'page'); END IF;
  IF p ? 'title' THEN t.title := cloud.trip_text(p, 'title', cloud.limit_of('trip_title_chars'), true, 'title'); END IF;
  IF p ? 'destination' THEN t.destination := cloud.trip_text(p, 'destination', cloud.limit_of('trip_destination_chars'), false, 'destination'); END IF;
  IF p ? 'currency' THEN t.currency := cloud.trip_text(p, 'currency', cloud.limit_of('trip_currency_chars'), false, 'currency'); END IF;
  IF p ? 'start_date' THEN t.start_date := cloud.trip_date(p ->> 'start_date'); END IF;
  IF p ? 'days' THEN
    IF jsonb_typeof(p -> 'days') <> 'number' THEN PERFORM cloud.fail('invalid', 'days'); END IF;
    v_days := (p ->> 'days')::INT;
    IF v_days < 1 OR v_days > cloud.limit_of('trip_days_max') OR EXISTS (SELECT 1 FROM public.cloud_trip_items WHERE trip_id = t.id AND day > v_days) THEN
      PERFORM cloud.fail('invalid', 'days');
    END IF;
    t.days := v_days;
  END IF;
  UPDATE public.cloud_trips SET title = t.title, destination = t.destination, currency = t.currency, start_date = t.start_date, days = t.days WHERE id = t.id;
  PERFORM cloud.touch_trip(t.id);
  SELECT * INTO t FROM public.cloud_trips WHERE id = t.id;
  RETURN cloud.trip_full(t, v_uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_trip(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips;
BEGIN
  t := cloud.trip_for(p_code, v_uid);
  IF t.owner <> v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  DELETE FROM public.cloud_trips WHERE id = t.id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_trip(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips;
  v_me  INT;
BEGIN
  t := cloud.trip_for(p_code, v_uid);
  IF t.owner = v_uid THEN PERFORM cloud.fail('forbidden'); END IF;
  SELECT member INTO v_me FROM public.cloud_trip_members WHERE trip_id = t.id AND user_id = v_uid;
  IF EXISTS (SELECT 1 FROM public.cloud_trip_expenses WHERE trip_id = t.id AND (paid_by = v_me OR participants @> to_jsonb(v_me))) THEN
    PERFORM cloud.fail('in_use');
  END IF;
  DELETE FROM public.cloud_trip_members WHERE trip_id = t.id AND user_id = v_uid;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.my_trips()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'code', t.id, 'title', t.title, 'destination', t.destination, 'days', t.days, 'start_date', t.start_date,
      'is_owner', t.owner = v_uid, 'expires_at', t.expires_at,
      'members', (SELECT count(*) FROM public.cloud_trip_members m WHERE m.trip_id = t.id)
    ) ORDER BY t.created_at DESC)
    FROM public.cloud_trips t
    WHERE t.expires_at > now() AND EXISTS (SELECT 1 FROM public.cloud_trip_members m WHERE m.trip_id = t.id AND m.user_id = v_uid)
  ), '[]'::jsonb);
END;
$$;

-- ---------------------------------------------------------------- plan
CREATE OR REPLACE FUNCTION cloud.check_item(t public.cloud_trips, p JSONB, OUT v_day INT, OUT v_time TEXT, OUT v_what TEXT, OUT v_place TEXT, OUT v_note TEXT)
LANGUAGE plpgsql AS $$
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN PERFORM cloud.fail('invalid', 'item'); END IF;
  IF jsonb_typeof(p -> 'day') IS DISTINCT FROM 'number' OR (p ->> 'day')::NUMERIC <> trunc((p ->> 'day')::NUMERIC)
     OR (p ->> 'day')::NUMERIC < 1 OR (p ->> 'day')::NUMERIC > t.days THEN
    PERFORM cloud.fail('invalid', 'day');
  END IF;
  v_day := (p ->> 'day')::INT;
  v_time := btrim(coalesce(p ->> 'time', ''));
  IF v_time <> '' AND v_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN PERFORM cloud.fail('invalid', 'time'); END IF;
  v_what := cloud.trip_text(p, 'what', cloud.limit_of('trip_what_chars'), true, 'what');
  v_place := cloud.trip_text(p, 'place', cloud.limit_of('trip_place_chars'), false, 'place');
  v_note := cloud.trip_text(p, 'note', cloud.limit_of('trip_note_chars'), false, 'note');
END;
$$;

CREATE OR REPLACE FUNCTION public.add_item(p_code TEXT, p JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
  c     RECORD;
  v_id  BIGINT;
BEGIN
  SELECT * INTO c FROM cloud.check_item(t, p);
  IF (SELECT count(*) FROM public.cloud_trip_items WHERE trip_id = t.id AND day = c.v_day) >= cloud.limit_of('trip_items_per_day') THEN
    PERFORM cloud.fail('limit_reached', 'items');
  END IF;
  INSERT INTO public.cloud_trip_items (trip_id, day, at_time, what, place, note) VALUES (t.id, c.v_day, c.v_time, c.v_what, c.v_place, c.v_note) RETURNING id INTO v_id;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_item(p_code TEXT, p_id BIGINT, p JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
  c     RECORD;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.cloud_trip_items WHERE id = p_id AND trip_id = t.id) THEN PERFORM cloud.fail('not_found'); END IF;
  SELECT * INTO c FROM cloud.check_item(t, p);
  IF (SELECT count(*) FROM public.cloud_trip_items WHERE trip_id = t.id AND day = c.v_day AND id <> p_id) >= cloud.limit_of('trip_items_per_day') THEN
    PERFORM cloud.fail('limit_reached', 'items');
  END IF;
  UPDATE public.cloud_trip_items SET day = c.v_day, at_time = c.v_time, what = c.v_what, place = c.v_place, note = c.v_note WHERE id = p_id AND trip_id = t.id;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_item(p_code TEXT, p_id BIGINT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
BEGIN
  DELETE FROM public.cloud_trip_items WHERE id = p_id AND trip_id = t.id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ---------------------------------------------------------------- packing
CREATE OR REPLACE FUNCTION public.add_packing(p_code TEXT, p_label TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
  v_label TEXT := btrim(coalesce(p_label, ''));
  v_id  BIGINT;
BEGIN
  IF v_label = '' OR char_length(v_label) > cloud.limit_of('trip_label_chars') THEN PERFORM cloud.fail('invalid', 'label'); END IF;
  IF (SELECT count(*) FROM public.cloud_trip_packing WHERE trip_id = t.id) >= cloud.limit_of('trip_packing') THEN PERFORM cloud.fail('limit_reached', 'packing'); END IF;
  INSERT INTO public.cloud_trip_packing (trip_id, label) VALUES (t.id, v_label) RETURNING id INTO v_id;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_packed(p_code TEXT, p_id BIGINT, p_done BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
BEGIN
  UPDATE public.cloud_trip_packing SET done = coalesce(p_done, FALSE) WHERE id = p_id AND trip_id = t.id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_packing(p_code TEXT, p_id BIGINT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
BEGIN
  DELETE FROM public.cloud_trip_packing WHERE id = p_id AND trip_id = t.id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ---------------------------------------------------------------- expenses
CREATE OR REPLACE FUNCTION public.add_expense(p_code TEXT, p_title TEXT, p_amount NUMERIC, p_paid_by INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
  v_title TEXT := btrim(coalesce(p_title, ''));
  v_id  BIGINT;
BEGIN
  IF v_title = '' OR char_length(v_title) > cloud.limit_of('trip_expense_title_chars') THEN PERFORM cloud.fail('invalid', 'title'); END IF;
  IF p_amount IS NULL OR p_amount <> trunc(p_amount) OR p_amount < 1 OR p_amount > 9999999999 THEN PERFORM cloud.fail('invalid', 'amount'); END IF;
  IF p_paid_by IS NULL OR NOT EXISTS (SELECT 1 FROM public.cloud_trip_members WHERE trip_id = t.id AND member = p_paid_by) THEN PERFORM cloud.fail('invalid', 'paid_by'); END IF;
  IF (SELECT count(*) FROM public.cloud_trip_expenses WHERE trip_id = t.id) >= cloud.limit_of('trip_expenses') THEN PERFORM cloud.fail('limit_reached', 'expenses'); END IF;
  INSERT INTO public.cloud_trip_expenses (trip_id, title, amount, paid_by, participants)
  VALUES (t.id, v_title, p_amount::BIGINT, p_paid_by, (SELECT jsonb_agg(member ORDER BY member) FROM public.cloud_trip_members WHERE trip_id = t.id))
  RETURNING id INTO v_id;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_expense(p_code TEXT, p_id BIGINT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  t     public.cloud_trips := cloud.trip_for(p_code, v_uid);
BEGIN
  DELETE FROM public.cloud_trip_expenses WHERE id = p_id AND trip_id = t.id;
  IF NOT FOUND THEN PERFORM cloud.fail('not_found'); END IF;
  PERFORM cloud.touch_trip(t.id);
  RETURN jsonb_build_object('ok', true);
END;
$$;

SELECT cloud.expose('public.create_trip(text, text, text, integer, text, text)'::regprocedure);
SELECT cloud.expose('public.get_trip(text, integer)'::regprocedure);
SELECT cloud.expose('public.join_trip(text, text)'::regprocedure);
SELECT cloud.expose('public.update_trip(text, jsonb)'::regprocedure);
SELECT cloud.expose('public.delete_trip(text)'::regprocedure);
SELECT cloud.expose('public.leave_trip(text)'::regprocedure);
SELECT cloud.expose('public.my_trips()'::regprocedure);
SELECT cloud.expose('public.add_item(text, jsonb)'::regprocedure);
SELECT cloud.expose('public.update_item(text, bigint, jsonb)'::regprocedure);
SELECT cloud.expose('public.delete_item(text, bigint)'::regprocedure);
SELECT cloud.expose('public.add_packing(text, text)'::regprocedure);
SELECT cloud.expose('public.set_packed(text, bigint, boolean)'::regprocedure);
SELECT cloud.expose('public.delete_packing(text, bigint)'::regprocedure);
SELECT cloud.expose('public.add_expense(text, text, numeric, integer)'::regprocedure);
SELECT cloud.expose('public.delete_expense(text, bigint)'::regprocedure);

-- ==================================================================
-- 20261126000000_reviews_and_data_diet.sql
-- ==================================================================
-- ====================================================================
-- STAR REVIEWS, AND ONLY THREE KINDS OF PERMANENT DATA
--
-- Permanent: the user profile, landing pages, and the review counts below. Everything else in the database is
-- temporary and deleted automatically (forms, polls, trips, game rooms).
--
-- Reviews are one tiny table: five rows, one for each number of stars, holding how many people gave that many.
-- No names, no text. Each person has one rating (kept in their own profile row, so it can be changed rather than
-- added again); the counts are moved by one function and can never drift from the accounts.
-- ====================================================================

-- 1. The tool-usage counters are no longer kept online (the app keeps its own recent-tools list on the device).
DROP VIEW IF EXISTS public.user_tool_usage;
DROP FUNCTION IF EXISTS public.increment_tool_usage(TEXT, TEXT, INT);
DROP FUNCTION IF EXISTS public.increment_tool_usage(VARCHAR, VARCHAR);
DROP FUNCTION IF EXISTS public.increment_tool_usage(TEXT, BIGINT);
DROP FUNCTION IF EXISTS public.increment_tool_usage(TEXT, TEXT);
DROP TABLE IF EXISTS public.user_feature_usage;

-- 2. The review counts.
CREATE TABLE IF NOT EXISTS public.reviews (
  stars SMALLINT PRIMARY KEY CHECK (stars BETWEEN 1 AND 5),
  total BIGINT NOT NULL DEFAULT 0 CHECK (total >= 0)
);
INSERT INTO public.reviews (stars) SELECT s FROM generate_series(1, 5) AS s ON CONFLICT (stars) DO NOTHING;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.reviews FROM PUBLIC, anon, authenticated;

-- 3. A person's own rating lives in their profile row.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS review_stars SMALLINT CHECK (review_stars BETWEEN 1 AND 5);

-- Profiles are created by the sign-up trigger and read by their owner. Nobody changes them directly: that would let
-- a rating be rewritten without the counts moving.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
GRANT SELECT ON TABLE public.profiles TO authenticated; -- the existing policy lets a person read only their own row

-- 4. Giving (or changing) a rating.
CREATE OR REPLACE FUNCTION public.submit_review(p_stars NUMERIC)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_new SMALLINT;
  v_old SMALLINT;
BEGIN
  IF p_stars IS NULL OR p_stars <> trunc(p_stars) OR p_stars < 1 OR p_stars > 5 THEN
    PERFORM cloud.fail('invalid', 'stars');
  END IF;
  v_new := p_stars::SMALLINT;

  SELECT review_stars INTO v_old FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF v_old IS NOT DISTINCT FROM v_new THEN
    RETURN jsonb_build_object('ok', true, 'stars', v_new);
  END IF;

  IF v_old IS NOT NULL THEN
    UPDATE public.reviews SET total = GREATEST(total - 1, 0) WHERE stars = v_old;
  END IF;
  UPDATE public.reviews SET total = total + 1 WHERE stars = v_new;
  UPDATE public.profiles SET review_stars = v_new WHERE id = v_uid;
  RETURN jsonb_build_object('ok', true, 'stars', v_new);
END;
$$;
SELECT cloud.expose('public.submit_review(numeric)'::regprocedure);

-- 5. Deleting an account takes its star out of the count.
CREATE OR REPLACE FUNCTION public.release_review_on_profile_delete()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.review_stars IS NOT NULL THEN
    UPDATE public.reviews SET total = GREATEST(total - 1, 0) WHERE stars = OLD.review_stars;
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.release_review_on_profile_delete() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS release_review_on_profile_delete ON public.profiles;
CREATE TRIGGER release_review_on_profile_delete BEFORE DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.release_review_on_profile_delete();

-- 6. Trigger functions are not meant to be called by anyone. They run when a row is created or changed; the right to
-- call them was left open to everybody by default, so close it. (Triggers keep working: the check happens when the
-- trigger is created, not each time it fires.)
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;

-- ==================================================================
-- 20261126000100_delete_account.sql
-- ==================================================================
-- ====================================================================
-- DELETE MY ACCOUNT
-- A person can erase their own account in one step: the sign-in record, the profile (and with it their star, which
-- comes out of the count), their landing page, and everything they made or joined. Every table that mentions a
-- person is linked to the sign-in record with "delete along with it", so nothing is left behind; the test for this
-- looks at every uuid column in the database, so a table added later is covered too.
--
-- It needs the exact words as confirmation, so it cannot happen by a stray call, and it only ever deletes the caller.
-- It runs with its owner's rights because only the owner may delete from auth.users (the sign-in table).
-- ====================================================================

CREATE OR REPLACE FUNCTION public.delete_my_account(p_confirm TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  IF p_confirm IS DISTINCT FROM 'delete my account' THEN
    PERFORM cloud.fail('invalid', 'confirm');
  END IF;
  DELETE FROM auth.users WHERE id = v_uid;
  RETURN jsonb_build_object('ok', true);
END;
$$;
SELECT cloud.expose('public.delete_my_account(text)'::regprocedure);

-- ==================================================================
-- 20261126000200_database_final.sql
-- ==================================================================
-- ====================================================================
-- THE DATABASE, FINISHED
-- Closes the last small gaps found by testing on a copy of how a real Supabase project hands out rights:
--  1. Sign-up can never fail because of a profile: two accounts may share an email (Google and a password, say),
--     a name is found wherever the sign-in provider puts it, and anyone missing a profile is given one.
--  2. Signed-in people may read their own profile row and do nothing else with that table.
--  3. Clean-up stays fast (an index on each expiry time) and also happens now and then when something is created, so
--     data still disappears if the hourly job (pg_cron) was never switched on. A clean-up fault never blocks anyone.
-- Safe to run again.
-- ====================================================================

-- 1. Profiles ---------------------------------------------------------------------------------------------------
-- An email is not unique to a person across sign-in methods, and a clash here used to make the whole sign-up fail.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_email_key;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    new.id,
    new.email,
    COALESCE(
      NULLIF(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(btrim(new.raw_user_meta_data ->> 'name'), ''),
      NULLIF(split_part(COALESCE(new.email, ''), '@', 1), ''),
      'Friend'
    )
  )
  ON CONFLICT DO NOTHING; -- never let a profile problem stop a person signing up
  RETURN new;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Anyone who signed up before the profile trigger existed gets their profile now.
INSERT INTO public.profiles (id, email, display_name)
SELECT u.id, u.email,
       COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), ''), NULLIF(btrim(u.raw_user_meta_data ->> 'name'), ''), NULLIF(split_part(COALESCE(u.email, ''), '@', 1), ''), 'Friend')
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT DO NOTHING;

-- 2. What people may do with the profile table: read their own row (the policy limits it to that), nothing more.
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;

-- Rating: same as before, but a person who is somehow missing a profile is given one instead of being refused.
CREATE OR REPLACE FUNCTION public.submit_review(p_stars NUMERIC)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
  v_new SMALLINT;
  v_old SMALLINT;
BEGIN
  IF p_stars IS NULL OR p_stars <> trunc(p_stars) OR p_stars < 1 OR p_stars > 5 THEN
    PERFORM cloud.fail('invalid', 'stars');
  END IF;
  v_new := p_stars::SMALLINT;

  INSERT INTO public.profiles (id, email, display_name)
  SELECT u.id, u.email, COALESCE(NULLIF(split_part(COALESCE(u.email, ''), '@', 1), ''), 'Friend') FROM auth.users u WHERE u.id = v_uid
  ON CONFLICT DO NOTHING;

  SELECT review_stars INTO v_old FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  IF v_old IS NOT DISTINCT FROM v_new THEN
    RETURN jsonb_build_object('ok', true, 'stars', v_new);
  END IF;

  IF v_old IS NOT NULL THEN
    UPDATE public.reviews SET total = GREATEST(total - 1, 0) WHERE stars = v_old;
  END IF;
  UPDATE public.reviews SET total = total + 1 WHERE stars = v_new;
  UPDATE public.profiles SET review_stars = v_new WHERE id = v_uid;
  RETURN jsonb_build_object('ok', true, 'stars', v_new);
END;
$$;
SELECT cloud.expose('public.submit_review(numeric)'::regprocedure);

-- 3. Clean-up -------------------------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS cloud_forms_expires_idx ON public.cloud_forms (expires_at);
CREATE INDEX IF NOT EXISTS cloud_polls_expires_idx ON public.cloud_polls (expires_at);
CREATE INDEX IF NOT EXISTS cloud_rooms_expires_idx ON public.cloud_rooms (expires_at);
CREATE INDEX IF NOT EXISTS cloud_trips_expires_idx ON public.cloud_trips (expires_at);

-- Out of every 100 things created, this many also sweep up what has expired (0 turns it off).
INSERT INTO cloud.limits (name, value) VALUES ('purge_chance_percent', 2) ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE OR REPLACE FUNCTION cloud.maybe_purge()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF random() * 100 < cloud.limit_of('purge_chance_percent') THEN
    BEGIN
      PERFORM cloud.purge_expired();
    EXCEPTION WHEN OTHERS THEN
      NULL; -- clean-up is a favour, never a reason to refuse someone's request
    END;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS cloud_forms_maybe_purge ON public.cloud_forms;
CREATE TRIGGER cloud_forms_maybe_purge AFTER INSERT ON public.cloud_forms FOR EACH STATEMENT EXECUTE FUNCTION cloud.maybe_purge();
DROP TRIGGER IF EXISTS cloud_polls_maybe_purge ON public.cloud_polls;
CREATE TRIGGER cloud_polls_maybe_purge AFTER INSERT ON public.cloud_polls FOR EACH STATEMENT EXECUTE FUNCTION cloud.maybe_purge();
DROP TRIGGER IF EXISTS cloud_rooms_maybe_purge ON public.cloud_rooms;
CREATE TRIGGER cloud_rooms_maybe_purge AFTER INSERT ON public.cloud_rooms FOR EACH STATEMENT EXECUTE FUNCTION cloud.maybe_purge();
DROP TRIGGER IF EXISTS cloud_trips_maybe_purge ON public.cloud_trips;
CREATE TRIGGER cloud_trips_maybe_purge AFTER INSERT ON public.cloud_trips FOR EACH STATEMENT EXECUTE FUNCTION cloud.maybe_purge();

-- 4. Most used features ------------------------------------------------------------------------------------------
-- The fourth lasting thing we keep, next to profiles, landing pages and star ratings: ONE total per tool (how many times
-- it has been used by everyone together), so we can see which features people use most. It holds no names, no accounts and
-- nothing about what was typed: a tool's address (like "pdf-merger") and a number. Deleting an account leaves it as it is,
-- because it was never linked to anyone.
INSERT INTO cloud.limits (name, value) VALUES ('tool_usage_rows', 500), ('tool_uses_per_day', 300)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.tool_usage (
  tool      TEXT PRIMARY KEY CHECK (tool ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
  total     BIGINT NOT NULL DEFAULT 0 CHECK (total >= 0),
  last_used TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tool_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.tool_usage FROM PUBLIC, anon, authenticated;

-- To keep one account from pumping the numbers, a profile remembers only how many uses were counted today (a day and a count).
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS uses_day DATE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS uses_today INT NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.record_tool_use(p_tool TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid  UUID := cloud.uid();
  v_tool TEXT := lower(btrim(coalesce(p_tool, '')));
  v_day  DATE := (now() AT TIME ZONE 'utc')::DATE;
  v_used INT;
BEGIN
  IF v_tool !~ '^[a-z0-9][a-z0-9-]{1,79}$' THEN
    PERFORM cloud.fail('invalid', 'tool');
  END IF;

  -- this account's count for today; past the daily cap, further uses are simply not counted (and nothing is said)
  UPDATE public.profiles
     SET uses_today = CASE WHEN uses_day = v_day THEN uses_today + 1 ELSE 1 END, uses_day = v_day
   WHERE id = v_uid
   RETURNING uses_today INTO v_used;
  IF v_used IS NULL OR v_used > cloud.limit_of('tool_uses_per_day') THEN
    RETURN jsonb_build_object('counted', false);
  END IF;

  -- the table cannot grow past its cap with made-up names
  IF NOT EXISTS (SELECT 1 FROM public.tool_usage WHERE tool = v_tool)
     AND (SELECT count(*) FROM public.tool_usage) >= cloud.limit_of('tool_usage_rows') THEN
    RETURN jsonb_build_object('counted', false);
  END IF;

  INSERT INTO public.tool_usage AS u (tool, total, last_used) VALUES (v_tool, 1, now())
  ON CONFLICT (tool) DO UPDATE SET total = u.total + 1, last_used = now();
  RETURN jsonb_build_object('counted', true);
END;
$$;
SELECT cloud.expose('public.record_tool_use(text)'::regprocedure);

-- 5. Supabase's own helper -------------------------------------------------------------------------------------------
-- Every Supabase project comes with public.rls_auto_enable(), which switches row-level security on for new tables. It is
-- meant to be run by the database itself, never by a visitor, but it is open to everybody by default. Close it. (The
-- database still runs it when a table is created: that check is made when the trigger is set up, not each time.)
DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

-- ==================================================================
-- 20261127000000_games_rematch.sql
-- ==================================================================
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

-- ==================================================================
-- 20261130000000_games_presence.sql
-- ==================================================================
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

-- ==================================================================
-- 20261130000100_games_leave.sql
-- ==================================================================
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

-- ==================================================================
-- 20261201000000_chains.sql
-- ==================================================================
-- ====================================================================
-- CHAINS: a person's own list of tools, run in order. Saved to their account, so they keep them on every device.
-- A chain holds only a name and its steps (which tool, and the settings they chose). It never holds a file, a result
-- or anything that was run. Deleting the account deletes its chains.
-- ====================================================================

INSERT INTO cloud.limits (name, value) VALUES
  ('chains_total', 20),
  ('chain_name_chars', 60),
  ('chain_steps_max', 10),
  ('chain_settings_chars', 4000)
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.cloud_chains (
  id         TEXT PRIMARY KEY DEFAULT cloud.new_id(8),
  owner      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  steps      JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cloud_chains_owner_idx ON public.cloud_chains (owner);

ALTER TABLE public.cloud_chains ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cloud_chains FROM PUBLIC, anon, authenticated;

-- Owned by the person, so "delete everything I made" and deleting the account both remove them.
INSERT INTO cloud.owned (tbl, owner_col) VALUES ('public.cloud_chains'::regclass, 'owner') ON CONFLICT DO NOTHING;

-- Checks the steps, and returns them tidied (tool and settings only; anything else is dropped).
CREATE OR REPLACE FUNCTION cloud.clean_chain_steps(p_steps JSONB)
RETURNS JSONB LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_clean JSONB := '[]'::jsonb;
  v_item  JSONB;
  v_slug  TEXT;
BEGIN
  IF jsonb_typeof(p_steps) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_steps) < 1
     OR jsonb_array_length(p_steps) > cloud.limit_of('chain_steps_max') THEN
    PERFORM cloud.fail('invalid', 'steps');
  END IF;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_steps) LOOP
    IF jsonb_typeof(v_item) IS DISTINCT FROM 'object' OR jsonb_typeof(v_item -> 'slug') IS DISTINCT FROM 'string' THEN
      PERFORM cloud.fail('invalid', 'step');
    END IF;
    v_slug := lower(btrim(v_item ->> 'slug'));
    IF v_slug !~ '^[a-z0-9][a-z0-9-]{1,79}$' THEN
      PERFORM cloud.fail('invalid', 'step');
    END IF;
    IF v_item ? 'settings' AND jsonb_typeof(v_item -> 'settings') NOT IN ('object', 'null') THEN
      PERFORM cloud.fail('invalid', 'settings');
    END IF;
    IF char_length(coalesce((v_item -> 'settings')::TEXT, '{}')) > cloud.limit_of('chain_settings_chars') THEN
      PERFORM cloud.fail('invalid', 'settings');
    END IF;
    v_clean := v_clean || jsonb_build_array(jsonb_build_object(
      'id', coalesce(nullif(btrim(v_item ->> 'id'), ''), v_slug || '-' || (jsonb_array_length(v_clean) + 1)),
      'slug', v_slug,
      'settings', coalesce(v_item -> 'settings', '{}'::jsonb)
    ));
  END LOOP;
  RETURN v_clean;
END;
$$;

-- Save a new chain (no id) or change one of mine (with its id). Returns { id }.
CREATE OR REPLACE FUNCTION public.save_chain(p_id TEXT, p_name TEXT, p_steps JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid   UUID := cloud.uid();
  v_name  TEXT := btrim(coalesce(p_name, ''));
  v_steps JSONB := cloud.clean_chain_steps(p_steps);
  v_id    TEXT;
BEGIN
  IF v_name = '' OR char_length(v_name) > cloud.limit_of('chain_name_chars') THEN
    PERFORM cloud.fail('invalid', 'name');
  END IF;
  IF p_id IS NULL OR btrim(p_id) = '' THEN
    IF (SELECT count(*) FROM public.cloud_chains WHERE owner = v_uid) >= cloud.limit_of('chains_total') THEN
      PERFORM cloud.fail('limit_reached', 'chains');
    END IF;
    INSERT INTO public.cloud_chains (owner, name, steps) VALUES (v_uid, v_name, v_steps) RETURNING id INTO v_id;
  ELSE
    UPDATE public.cloud_chains SET name = v_name, steps = v_steps, updated_at = now()
     WHERE id = btrim(p_id) AND owner = v_uid
     RETURNING id INTO v_id;
    IF NOT FOUND THEN
      PERFORM cloud.fail('not_found');
    END IF;
  END IF;
  RETURN jsonb_build_object('id', v_id);
END;
$$;

-- My chains, newest change first.
CREATE OR REPLACE FUNCTION public.list_chains()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'steps', c.steps, 'updated_at', c.updated_at) ORDER BY c.updated_at DESC)
    FROM public.cloud_chains c WHERE c.owner = v_uid
  ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_chain(p_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  DELETE FROM public.cloud_chains WHERE id = btrim(coalesce(p_id, '')) AND owner = v_uid;
  IF NOT FOUND THEN
    PERFORM cloud.fail('not_found');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

DO $$
BEGIN
  PERFORM cloud.expose('public.save_chain(text, text, jsonb)'::regprocedure);
  PERFORM cloud.expose('public.list_chains()'::regprocedure);
  PERFORM cloud.expose('public.delete_chain(text)'::regprocedure);
END $$;

-- ==================================================================
-- 20261202000000_discovery.sql
-- ==================================================================
-- ====================================================================
-- OPEN-SOURCE DISCOVERY: a report of useful GitHub projects, made once a day by a scheduled job on the server.
-- Public content only (no account, no person): the reports, and a history of which projects were reported so none is
-- repeated. Reports and that history are kept for one week, then deleted. Only the server (with its service key) writes; anyone can read the latest.
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.oss_reports (
  id                 BIGSERIAL PRIMARY KEY,
  run_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  window_from        TIMESTAMPTZ NOT NULL,
  window_to          TIMESTAMPTZ NOT NULL,
  candidates_checked INT NOT NULL DEFAULT 0,
  body               JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS oss_reports_run_idx ON public.oss_reports (run_at DESC);

-- One row per project ever reported: the key that stops the same project being reported again.
CREATE TABLE IF NOT EXISTS public.oss_repo_history (
  url              TEXT PRIMARY KEY CHECK (url ~ '^https://github\.com/[^/]+/[^/]+$'),
  first_reported   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_reported    TIMESTAMPTZ NOT NULL DEFAULT now(),
  stars_at_report  INT NOT NULL DEFAULT 0,
  pushed_at        TIMESTAMPTZ
);

ALTER TABLE public.oss_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oss_repo_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.oss_reports, public.oss_repo_history FROM PUBLIC, anon, authenticated;
-- the report's counter is a sequence, and a table's rights do not cover it: close it too
REVOKE ALL ON SEQUENCE public.oss_reports_id_seq FROM PUBLIC, anon, authenticated;

-- The latest report and the dates of the last few, for everyone (no sign-in needed).
CREATE OR REPLACE FUNCTION public.get_discovery()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r public.oss_reports;
BEGIN
  SELECT * INTO r FROM public.oss_reports ORDER BY run_at DESC LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('report', NULL, 'recent_runs', '[]'::jsonb);
  END IF;
  RETURN jsonb_build_object(
    'report', jsonb_build_object('id', r.id, 'run_at', r.run_at, 'window_from', r.window_from, 'window_to', r.window_to,
                                 'candidates_checked', r.candidates_checked) || r.body,
    'recent_runs', coalesce((SELECT jsonb_agg(jsonb_build_object('id', x.id, 'run_at', x.run_at) ORDER BY x.run_at DESC)
                             FROM (SELECT id, run_at FROM public.oss_reports ORDER BY run_at DESC LIMIT 20) x), '[]'::jsonb)
  );
END;
$$;

-- Reports, and the repeat history of projects, older than one week are deleted. Returns how many reports went.
CREATE OR REPLACE FUNCTION public.purge_discovery()
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n INT;
BEGIN
  DELETE FROM public.oss_reports WHERE run_at < now() - interval '7 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM public.oss_repo_history WHERE last_reported < now() - interval '7 days';
  RETURN n;
END;
$$;

DO $$
BEGIN
  PERFORM cloud.expose('public.get_discovery()'::regprocedure, true);
  -- the clean-up is for the server only (its service key); no browser may run it
  REVOKE ALL ON FUNCTION public.purge_discovery() FROM PUBLIC, anon, authenticated;
END $$;

-- ==================================================================
-- Last steps
-- ==================================================================
-- Hourly clean-up of expired data (needs the pg_cron extension: Database > Extensions). If it is off this just says so.
select cloud.schedule_purge();
-- Make the API see the new functions straight away.
notify pgrst, 'reload schema';
-- A line for every run of the daily open-source report, so a missed or failed day shows its reason.
-- Only the server (service key) writes it; nobody else can read it. One small row a day.
CREATE TABLE IF NOT EXISTS public.oss_run_log (
  id          BIGSERIAL PRIMARY KEY,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  outcome     TEXT NOT NULL DEFAULT 'started',   -- started | saved | skipped | failed
  detail      TEXT
);
ALTER TABLE public.oss_run_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.oss_run_log FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.oss_run_log_id_seq FROM PUBLIC, anon, authenticated;

-- The log is temporary like the reports: lines older than one week are deleted with them.
CREATE OR REPLACE FUNCTION public.purge_discovery()
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n INT;
BEGIN
  DELETE FROM public.oss_reports WHERE run_at < now() - interval '7 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM public.oss_repo_history WHERE last_reported < now() - interval '7 days';
  DELETE FROM public.oss_run_log WHERE started_at < now() - interval '7 days';
  RETURN n;
END;
$$;
