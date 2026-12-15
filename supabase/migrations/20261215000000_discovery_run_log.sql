-- A line for every run of the daily open-source report, so a missed or failed day shows its reason.
-- Only the server (service key) writes it; nobody else can read it. One small row a day.
CREATE TABLE IF NOT EXISTS public.oss_run_log (
  id          BIGSERIAL PRIMARY KEY,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  outcome     TEXT NOT NULL DEFAULT 'started',   -- started | saved | skipped | failed
  detail      TEXT
);
ALTER TABLE public.oss_run_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.oss_run_log FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.oss_run_log_id_seq FROM PUBLIC, anon, authenticated;

-- The log is temporary like the reports: lines older than one week are deleted with them.
CREATE OR REPLACE FUNCTION public.purge_discovery()
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n INT;
BEGIN
  DELETE FROM public.oss_reports WHERE run_at < now() - interval '7 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM public.oss_repo_history WHERE last_reported < now() - interval '7 days';
  DELETE FROM public.oss_run_log WHERE started_at < now() - interval '7 days';
  RETURN n;
END;
$$;
