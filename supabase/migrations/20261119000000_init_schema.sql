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
