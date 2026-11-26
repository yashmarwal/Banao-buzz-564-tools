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
