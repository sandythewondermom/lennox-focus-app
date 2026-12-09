-- Kids' apps database (Supabase / Postgres)
-- Paste this whole file into Supabase: SQL Editor -> New query -> Run.
-- Safe to run more than once.
--
-- Design:
--   children      one row per child (Lennox, and any other kids later)
--   app_state     the full saved state of one app for one child (what the app loads and saves)
--   activity_log  one row per thing that happened (session done, weekly check-in...), for history and reports
-- Every row belongs to the signed-in parent (owner_id). Row Level Security makes sure
-- each parent can only ever read or change their own rows, even though the app's key is public.

create table if not exists public.children (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null,
  birth_date  date,
  notes       text,
  created_at  timestamptz not null default now()
);

create table if not exists public.app_state (
  child_id    uuid not null references public.children (id) on delete cascade,
  app         text not null,                 -- e.g. 'focus-program'
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  state       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  primary key (child_id, app)
);

create table if not exists public.activity_log (
  id          bigint generated always as identity primary key,
  child_id    uuid not null references public.children (id) on delete cascade,
  app         text not null,
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null,                 -- e.g. 'session_complete', 'weekly_checkin', 'observation'
  occurred_on date not null default current_date,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  unique (child_id, app, kind, occurred_on)  -- one entry per kind per day; re-saving updates it
);

create index if not exists activity_log_child_idx on public.activity_log (child_id, app, occurred_on);

-- Row Level Security: only the owner sees and edits their rows
alter table public.children     enable row level security;
alter table public.app_state    enable row level security;
alter table public.activity_log enable row level security;

drop policy if exists "own children"  on public.children;
drop policy if exists "own app state" on public.app_state;
drop policy if exists "own activity"  on public.activity_log;

create policy "own children" on public.children
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "own app state" on public.app_state
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid())
              and exists (select 1 from public.children c where c.id = child_id and c.owner_id = (select auth.uid())));

create policy "own activity" on public.activity_log
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid())
              and exists (select 1 from public.children c where c.id = child_id and c.owner_id = (select auth.uid())));

-- Keep updated_at fresh on every save
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists app_state_touch on public.app_state;
create trigger app_state_touch before update on public.app_state
  for each row execute function public.touch_updated_at();

-- Handy view for reports: weekly check-ins of every child, newest first
create or replace view public.weekly_checkins with (security_invoker = true) as
  select c.name as child, a.app, (a.data->>'week')::int as week, a.occurred_on, a.data
  from public.activity_log a join public.children c on c.id = a.child_id
  where a.kind = 'weekly_checkin'
  order by a.occurred_on desc;
