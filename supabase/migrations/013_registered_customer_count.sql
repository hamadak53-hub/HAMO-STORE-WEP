-- Public-safe aggregate only: expose the number of registered accounts, never user records.
create or replace function public.get_registered_customer_count()
returns bigint
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select count(*)::bigint from auth.users;
$$;

revoke all on function public.get_registered_customer_count() from public;
grant execute on function public.get_registered_customer_count() to anon, authenticated;
