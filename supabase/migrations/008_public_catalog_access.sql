-- Make active catalogue packages readable without signing in.
-- Anonymous visitors can read active rows only; admin write permissions remain unchanged.
drop policy if exists "Anyone can view active store services" on public.store_services;
drop policy if exists "Public can view active store services" on public.store_services;
drop policy if exists "Signed-in users can view active store services" on public.store_services;

grant select on public.store_services to anon, authenticated;

create policy "Public can view active store services"
on public.store_services
for select
to anon
using (active = true);

create policy "Signed-in users can view active store services"
on public.store_services
for select
to authenticated
using (active = true or public.is_store_admin());
