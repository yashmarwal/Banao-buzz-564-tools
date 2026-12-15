-- ====================================================================
-- BANAO BUZZ: DATABASE SELF-CHECK
-- Paste this into Supabase (Database > SQL editor > New query) and press Run. It changes nothing: it only looks.
-- Every row should say PASS. A row that says CHECK tells you, in plain words, what to look at.
-- ====================================================================
with
tbl as (
  select c.oid, c.relname, c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
),
permanent(name) as (values ('profiles'), ('reviews'), ('cloud_landings'), ('tool_usage'), ('cloud_chains')),
-- tables that are deleted automatically: the ones with an expiry date, and anything that is deleted along with them
temp_tables(name) as (
  with recursive t(oid) as (
    select tbl_oid from (select tbl::oid as tbl_oid from cloud.expiring) e
    union
    select c.conrelid from pg_constraint c join t on c.confrelid = t.oid where c.contype = 'f' and c.confdeltype = 'c'
  )
  select c.relname from t join pg_class c on c.oid = t.oid
),
checks(n, label, ok, detail) as (
  select 1, 'Every table has row-level security switched on',
    not exists (select 1 from tbl where not relrowsecurity),
    coalesce((select string_agg(relname, ', ') from tbl where not relrowsecurity), (select count(*) || ' tables, all protected' from tbl))
  union all
  select 2, 'Visitors who are not signed in have no rights on any table',
    not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'PUBLIC')),
    coalesce((select string_agg(distinct table_name, ', ') from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'PUBLIC')), 'none')
  union all
  select 3, 'Signed-in people can only read their own profile, nothing else in any table',
    not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated' and not (table_name = 'profiles' and privilege_type = 'SELECT')),
    coalesce((select string_agg(distinct table_name || ':' || privilege_type, ', ') from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated' and not (table_name = 'profiles' and privilege_type = 'SELECT')), 'only profiles: read')
  union all
  select 4, 'No counter or sequence is open to visitors or signed-in people',
    not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'S' and (has_sequence_privilege('anon', c.oid, 'USAGE') or has_sequence_privilege('authenticated', c.oid, 'USAGE'))),
    'sequences checked'
  union all
  select 5, 'Visitors can call only two functions: reading a public landing page, and reading the public daily report',
    coalesce((select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'execute')), '{}') = array['get_discovery', 'get_landing'],
    coalesce((select string_agg(p.proname, ', ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'execute')), 'none')
  union all
  select 6, 'No function is open to everybody by default',
    not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('public', p.oid, 'execute')),
    'checked'
  union all
  select 7, 'Every function that runs with its owner''s rights pins its search path',
    not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and p.prosecdef and not coalesce(p.proconfig::text ilike '%search_path=%', false)),
    coalesce((select string_agg(p.proname, ', ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and p.prosecdef and not coalesce(p.proconfig::text ilike '%search_path=%', false)), 'all pinned')
  union all
  select 8, 'The private helper area (cloud) cannot be reached by visitors or signed-in people',
    not has_schema_privilege('anon', 'cloud', 'USAGE') and not has_schema_privilege('authenticated', 'cloud', 'USAGE'),
    'schema cloud'
  union all
  select 9, 'The star counter holds exactly five rows, one for each of 1 to 5 stars',
    (select array_agg(stars order by stars) from public.reviews) = array[1, 2, 3, 4, 5]::smallint[],
    coalesce((select string_agg(stars || ' stars: ' || total, ', ' order by stars) from public.reviews), 'missing')
  union all
  select 10, 'Only these kinds of data are kept for ever: profiles, landing pages, star counts, tool-use totals and saved chains',
    not exists (select 1 from tbl where relname not in (select name from permanent) and relname not in (select name from temp_tables) and relname not in ('oss_reports', 'oss_repo_history', 'oss_run_log')),
    coalesce((select string_agg(relname, ', ') from tbl where relname not in (select name from permanent) and relname not in (select name from temp_tables) and relname not in ('oss_reports', 'oss_repo_history', 'oss_run_log')), 'everything else is deleted automatically')
  union all
  select 11, 'Everyone who has an account has a profile',
    not exists (select 1 from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)),
    (select count(*) || ' accounts' from auth.users)
  union all
  select 12, 'The hourly clean-up job is scheduled (needs the pg_cron extension: Database > Extensions)',
    case when to_regclass('cron.job') is null then false
         else coalesce(((xpath('/row/c/text()', query_to_xml('select count(*) as c from cron.job where jobname = ''banao-purge-expired''', false, true, '')))[1])::text::int, 0) > 0 end,
    case when to_regclass('cron.job') is null then 'pg_cron is off. Turn it on, then run:  select cloud.schedule_purge();   (until then, expired data is hidden at once and removed when new things are created)'
         else 'scheduled' end
)
select n, label, ok, case when ok then 'PASS' else 'CHECK' end as status, detail
from checks
order by n;
