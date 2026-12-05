-- HAMO STORE: Explicit USD to EGP conversion rate for supplier catalog pricing.
alter table public.store_pricing_settings
  add column if not exists usd_egp_rate numeric(14,6) not null default 55.25;

update public.store_pricing_settings
set usd_egp_rate = coalesce(usd_egp_rate, p2p_rate, 55.25)
where id = true;
