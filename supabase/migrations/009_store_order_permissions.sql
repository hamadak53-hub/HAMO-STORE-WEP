-- Ensure authenticated customers can create orders and read the inserted row.
-- RLS still restricts each customer to their own orders.
grant select, insert on table public.store_orders to authenticated;

drop policy if exists "Customers can create their own store orders" on public.store_orders;
create policy "Customers can create their own store orders"
on public.store_orders
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Customers can read their own store orders" on public.store_orders;
create policy "Customers can read their own store orders"
on public.store_orders
for select
to authenticated
using (auth.uid() = user_id);
