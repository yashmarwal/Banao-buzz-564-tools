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
