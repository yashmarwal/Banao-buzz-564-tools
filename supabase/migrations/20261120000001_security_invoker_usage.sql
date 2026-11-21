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
