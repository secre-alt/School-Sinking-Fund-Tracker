create table if not exists public.fund_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);

alter table public.fund_data enable row level security;

revoke all on table public.fund_data from anon, public;
grant select, insert, update on table public.fund_data to authenticated;

drop policy if exists "Users can read their own fund data" on public.fund_data;
create policy "Users can read their own fund data"
  on public.fund_data for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own fund data" on public.fund_data;
create policy "Users can create their own fund data"
  on public.fund_data for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own fund data" on public.fund_data;
create policy "Users can update their own fund data"
  on public.fund_data for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
