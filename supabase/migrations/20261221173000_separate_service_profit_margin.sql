-- Separate SMM/social service markup from the Binance coin markup.
alter table public.store_pricing_settings
  add column if not exists service_margin_percent numeric(7,3) not null default 10
  check (service_margin_percent >= 0 and service_margin_percent <= 500);
