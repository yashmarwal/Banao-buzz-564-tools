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
