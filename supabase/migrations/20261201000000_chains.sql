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
