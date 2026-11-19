-- ====================================================================
-- BANAO BUZZ 564: SUPABASE DATABASE INITIALIZATION SCHEMA
-- Strict Data Minimization & Zero User-Input Retention
-- ====================================================================

-- 1. PROFILES TABLE (Mirrors Supabase Auth Users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  display_name text,
  avatar_url text,
  theme_preference text default 'dark' check (theme_preference in ('dark', 'light', 'system')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. USER FEATURE USAGE TELEMETRY TABLE
-- Tracks ONLY tool identifier, category, and execution counter for "Most Used Tools"
-- STRICT GUARANTEE: Never stores inputs, files, outputs, or session content.
create table if not exists public.user_feature_usage (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  tool_id varchar(100) not null,
  category_id varchar(100) not null,
  usage_count integer default 1 not null,
  last_used_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint user_tool_unique unique (user_id, tool_id)
);

-- 3. INDEXES FOR HIGH-PERFORMANCE DASHBOARD QUERIES
create index if not exists idx_user_feature_usage_user_id on public.user_feature_usage(user_id);
create index if not exists idx_user_feature_usage_counts on public.user_feature_usage(user_id, usage_count desc);
create index if not exists idx_user_feature_usage_recent on public.user_feature_usage(user_id, last_used_at desc);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
alter table public.profiles enable row level security;
alter table public.user_feature_usage enable row level security;

-- Profiles: Users can only read and update their own profile
create policy "Users can read own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles
  for update
  using (auth.uid() = id);

-- Feature Usage: Users can only view and manage their own usage counters
create policy "Users can view own feature usage"
  on public.user_feature_usage
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own feature usage"
  on public.user_feature_usage
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own feature usage"
  on public.user_feature_usage
  for update
  using (auth.uid() = user_id);

-- 5. AUTOMATIC PROFILE PROVISIONING TRIGGER (On New Auth Sign-Up)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. ATOMIC USAGE INCREMENT RPC FUNCTION
create or replace function public.increment_tool_usage(
  p_tool_id varchar,
  p_category_id varchar
)
returns void
language plpgsql
security definer
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Unauthorized';
  end if;

  insert into public.user_feature_usage (user_id, tool_id, category_id, usage_count, last_used_at)
  values (v_user_id, p_tool_id, p_category_id, 1, timezone('utc'::text, now()))
  on conflict (user_id, tool_id)
  do update set
    usage_count = public.user_feature_usage.usage_count + 1,
    last_used_at = timezone('utc'::text, now());
end;
$$;
