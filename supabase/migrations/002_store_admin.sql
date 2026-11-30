-- HAMO STORE admin access and order management
create table if not exists public.store_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.store_admins enable row level security;
revoke all on table public.store_admins from anon, authenticated;
grant select on table public.store_admins to authenticated;
drop policy if exists "Admins can read their own admin membership" on public.store_admins;
create policy "Admins can read their own admin membership"
on public.store_admins for select to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.store_admins
    where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_store_admin() from public;
grant execute on function public.is_store_admin() to authenticated;

drop policy if exists "Store admins can read all orders" on public.store_orders;
create policy "Store admins can read all orders"
on public.store_orders for select to authenticated
using ((select public.is_store_admin()));

drop policy if exists "Store admins can update orders" on public.store_orders;
create policy "Store admins can update orders"
on public.store_orders for update to authenticated
using ((select public.is_store_admin()))
with check ((select public.is_store_admin()));

grant select, update on public.store_orders to authenticated;
