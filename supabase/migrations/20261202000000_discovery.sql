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
