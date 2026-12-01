-- Tabi: single private shared trip. Run in Supabase SQL Editor.
-- No emails, passwords or booking data belong in the repository.
begin;
create table if not exists public.tabi_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.tabi_trip (
  id integer primary key check (id = 1),
  payload jsonb check (payload is null or (jsonb_typeof(payload) = 'object' and payload->>'schema' = '1')),
  revision bigint not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.tabi_trip(id) values(1) on conflict do nothing;
alter table public.tabi_members enable row level security;
alter table public.tabi_trip enable row level security;
revoke all on public.tabi_members, public.tabi_trip from public, anon, authenticated;
grant select on public.tabi_members to authenticated;
grant select on public.tabi_trip to authenticated;
grant update(payload) on public.tabi_trip to authenticated;
drop policy if exists tabi_own_membership on public.tabi_members;
create policy tabi_own_membership on public.tabi_members for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists tabi_read_trip on public.tabi_trip;
create policy tabi_read_trip on public.tabi_trip for select to authenticated
  using (exists(select 1 from public.tabi_members m where m.user_id = (select auth.uid())));
drop policy if exists tabi_write_trip on public.tabi_trip;
create policy tabi_write_trip on public.tabi_trip for update to authenticated
  using (exists(select 1 from public.tabi_members m where m.user_id = (select auth.uid())))
  with check (exists(select 1 from public.tabi_members m where m.user_id = (select auth.uid())));
create or replace function public.tabi_bump_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.tabi_bump_revision() from public, anon, authenticated;
drop trigger if exists tabi_revision on public.tabi_trip;
create trigger tabi_revision before update on public.tabi_trip
for each row execute function public.tabi_bump_revision();
commit;

-- AFTER creating and confirming your two Auth users, run separately:
-- insert into public.tabi_members(user_id)
-- select id from auth.users
-- where lower(email) in ('EMAIL_1', 'EMAIL_2')
-- on conflict do nothing;
-- select m.user_id, u.email from public.tabi_members m join auth.users u on u.id=m.user_id;
