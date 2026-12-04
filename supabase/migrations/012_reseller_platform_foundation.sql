-- HAMO STORE reseller foundation (phase 1)
-- No public API is enabled by this migration. All privileged operations remain server-side.
create table if not exists public.store_resellers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 120),
  website_url text,
  contact_phone text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  approved_at timestamptz,
  approved_by uuid references auth.users(id),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_resellers_approval_state_check check (
    (status = 'approved' and approved_at is not null) or status <> 'approved'
  )
);
create table if not exists public.store_reseller_api_keys (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.store_resellers(id) on delete cascade,
  label text not null default 'Default key' check (char_length(btrim(label)) between 1 and 80),
  key_prefix text not null,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  constraint store_reseller_api_keys_prefix_check check (char_length(key_prefix) between 6 and 20)
);
create index if not exists store_reseller_api_keys_reseller_idx on public.store_reseller_api_keys(reseller_id);
create table if not exists public.store_reseller_pricing (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.store_resellers(id) on delete cascade,
  service_id uuid not null references public.store_services(id) on delete cascade,
  price numeric(18,6) not null check (price >= 0),
  currency text not null default 'EGP' check (currency = 'EGP'),
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (reseller_id, service_id)
);
create index if not exists store_reseller_pricing_service_idx on public.store_reseller_pricing(service_id);
create table if not exists public.store_reseller_transactions (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.store_resellers(id) on delete cascade,
  amount numeric(18,6) not null check (amount <> 0),
  transaction_type text not null check (transaction_type in ('credit','debit','refund','adjustment')),
  reference_order_id uuid references public.store_orders(id) on delete set null,
  idempotency_key text,
  description text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint store_reseller_transactions_sign_check check (
    (transaction_type in ('credit','refund') and amount > 0) or
    (transaction_type = 'debit' and amount < 0) or transaction_type = 'adjustment'
  )
);
create index if not exists store_reseller_transactions_reseller_created_idx
  on public.store_reseller_transactions(reseller_id, created_at desc);
create unique index if not exists store_reseller_transactions_idempotency_uidx
  on public.store_reseller_transactions(reseller_id, idempotency_key)
  where idempotency_key is not null;
create table if not exists public.store_reseller_api_requests (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.store_resellers(id) on delete cascade,
  idempotency_key text not null,
  action text not null check (action in ('services','balance','add','status','refill','cancel')),
  request_hash text not null,
  response_json jsonb,
  store_order_id uuid references public.store_orders(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (reseller_id, idempotency_key)
);
create index if not exists store_reseller_api_requests_reseller_created_idx
  on public.store_reseller_api_requests(reseller_id, created_at desc);
alter table public.store_orders add column if not exists reseller_id uuid references public.store_resellers(id) on delete set null;
create index if not exists store_orders_reseller_created_idx on public.store_orders(reseller_id, created_at desc) where reseller_id is not null;
alter table public.store_resellers enable row level security;
alter table public.store_reseller_api_keys enable row level security;
alter table public.store_reseller_pricing enable row level security;
alter table public.store_reseller_transactions enable row level security;
alter table public.store_reseller_api_requests enable row level security;
drop policy if exists "Resellers can read own reseller profile" on public.store_resellers;
create policy "Resellers can read own reseller profile" on public.store_resellers for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can apply as a reseller" on public.store_resellers;
create policy "Users can apply as a reseller" on public.store_resellers for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending' and approved_at is null and approved_by is null);
drop policy if exists "Store admins can manage reseller profiles" on public.store_resellers;
create policy "Store admins can manage reseller profiles" on public.store_resellers for all to authenticated using ((select is_store_admin())) with check ((select is_store_admin()));
drop policy if exists "Resellers can read own pricing" on public.store_reseller_pricing;
create policy "Resellers can read own pricing" on public.store_reseller_pricing for select to authenticated using (exists (select 1 from public.store_resellers r where r.id = reseller_id and r.user_id = (select auth.uid()) and r.status = 'approved'));
drop policy if exists "Store admins can manage reseller pricing" on public.store_reseller_pricing;
create policy "Store admins can manage reseller pricing" on public.store_reseller_pricing for all to authenticated using ((select is_store_admin())) with check ((select is_store_admin()));
drop policy if exists "Resellers can read own ledger" on public.store_reseller_transactions;
create policy "Resellers can read own ledger" on public.store_reseller_transactions for select to authenticated using (exists (select 1 from public.store_resellers r where r.id = reseller_id and r.user_id = (select auth.uid())));
drop policy if exists "Store admins can manage reseller ledger" on public.store_reseller_transactions;
create policy "Store admins can manage reseller ledger" on public.store_reseller_transactions for all to authenticated using ((select is_store_admin())) with check ((select is_store_admin()));
revoke all on public.store_reseller_api_keys from anon, authenticated;
revoke all on public.store_reseller_api_requests from anon, authenticated;
revoke all on public.store_reseller_transactions from anon;
revoke all on public.store_reseller_pricing from anon;
revoke all on public.store_resellers from anon;
grant select, insert on public.store_resellers to authenticated;
grant select on public.store_reseller_pricing to authenticated;
grant select on public.store_reseller_transactions to authenticated;
grant all on public.store_reseller_api_keys to service_role;
grant all on public.store_reseller_api_requests to service_role;
grant all on public.store_reseller_transactions to service_role;
grant all on public.store_reseller_pricing to service_role;
grant all on public.store_resellers to service_role;
