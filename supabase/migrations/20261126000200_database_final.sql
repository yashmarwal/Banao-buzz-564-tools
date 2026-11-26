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
