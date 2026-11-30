-- HAMO STORE customer orders
create table if not exists public.store_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  service text not null,
  package_name text not null,
  price_label text not null,
  account_identifier text not null,
  notes text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
alter table public.store_orders enable row level security;
create policy "Customers can read their own store orders"
on public.store_orders for select to authenticated
using (auth.uid() = user_id);
create policy "Customers can create their own store orders"
on public.store_orders for insert to authenticated
with check (auth.uid() = user_id);
create index if not exists store_orders_user_created_idx
on public.store_orders(user_id, created_at desc);
