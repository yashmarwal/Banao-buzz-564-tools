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
