-- Sheriff Passport Assistance portal schema.
-- Safe to run more than once. This uses spa_ prefixed tables and does not
-- modify the earlier generic profiles/services/requests/payments/documents tables.

create table if not exists public.spa_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.spa_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service text not null,
  city text not null,
  description text not null default '',
  status text not null default 'pending'
    check (status in ('pending','in_progress','completed','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists spa_requests_user_id_created_at_idx
  on public.spa_requests(user_id, created_at desc);
create index if not exists spa_requests_created_at_idx
  on public.spa_requests(created_at desc);

alter table public.spa_admins enable row level security;
alter table public.spa_requests enable row level security;

create or replace function public.spa_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.spa_admins
    where user_id = (select auth.uid())
  );
$$;

drop policy if exists "spa_admins_read_own" on public.spa_admins;
create policy "spa_admins_read_own"
on public.spa_admins for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "spa_requests_read_own_or_admin" on public.spa_requests;
create policy "spa_requests_read_own_or_admin"
on public.spa_requests for select
to authenticated
using (user_id = (select auth.uid()) or public.spa_is_admin());

drop policy if exists "spa_requests_insert_own" on public.spa_requests;
create policy "spa_requests_insert_own"
on public.spa_requests for insert
to authenticated
with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "spa_requests_admin_update" on public.spa_requests;
create policy "spa_requests_admin_update"
on public.spa_requests for update
to authenticated
using (public.spa_is_admin())
with check (public.spa_is_admin());

-- Optional updated_at trigger
create or replace function public.spa_set_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists spa_requests_set_updated_at on public.spa_requests;
create trigger spa_requests_set_updated_at
before update on public.spa_requests
for each row execute function public.spa_set_updated_at();
