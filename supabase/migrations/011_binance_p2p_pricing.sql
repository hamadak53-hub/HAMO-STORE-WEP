-- HAMO STORE: Binance P2P-based service pricing.
-- Existing EGP prices are preserved. Only services with cost_usdt set are recalculated.
alter table public.store_services
  add column if not exists cost_usdt numeric(14,6),
  add column if not exists auto_price_enabled boolean not null default false;

create table if not exists public.store_pricing_settings (
  id boolean primary key default true check (id = true),
  margin_percent numeric(7,3) not null default 10 check (margin_percent >= 0 and margin_percent <= 300),
  enabled boolean not null default false,
  fiat text not null default 'EGP',
  asset text not null default 'USDT',
  trade_type text not null default 'BUY' check (trade_type in ('BUY','SELL')),
  p2p_rate numeric(14,6),
  rate_updated_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now()
);
insert into public.store_pricing_settings(id) values(true) on conflict(id) do nothing;

create table if not exists public.store_price_audit (
  id bigint generated always as identity primary key,
  service_id uuid references public.store_services(id) on delete set null,
  old_price numeric(12,2),
  new_price numeric(12,2),
  cost_usdt numeric(14,6),
  p2p_rate numeric(14,6),
  margin_percent numeric(7,3),
  created_at timestamptz not null default now()
);

alter table public.store_pricing_settings enable row level security;
alter table public.store_price_audit enable row level security;
drop policy if exists "Admins manage pricing settings" on public.store_pricing_settings;
create policy "Admins manage pricing settings" on public.store_pricing_settings
for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
drop policy if exists "Admins read price audit" on public.store_price_audit;
create policy "Admins read price audit" on public.store_price_audit
for select to authenticated using (public.is_store_admin());
grant select, insert, update, delete on public.store_pricing_settings to authenticated;
grant select on public.store_price_audit to authenticated;
grant usage, select on sequence public.store_price_audit_id_seq to authenticated;
