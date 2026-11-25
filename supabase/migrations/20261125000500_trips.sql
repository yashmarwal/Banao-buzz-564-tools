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
