-- HAMO STORE coupon management
create table if not exists public.store_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null default 'percent' check (discount_type in ('percent','fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order numeric(12,2) not null default 0 check (min_order >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100),
  check (expires_at is null or expires_at > starts_at)
);
create index if not exists store_coupons_active_idx on public.store_coupons(active, expires_at);
alter table public.store_coupons enable row level security;
grant select, insert, update, delete on public.store_coupons to authenticated;
drop policy if exists "Admins manage store coupons" on public.store_coupons;
create policy "Admins manage store coupons" on public.store_coupons
for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

-- Secure validation endpoint; only active, in-date, unused-enough codes are returned.
create or replace function public.validate_store_coupon(p_code text, p_order_total numeric)
returns table(coupon_id uuid, code text, discount_type text, discount_value numeric, discount_amount numeric, final_total numeric)
language plpgsql security definer set search_path = '' as $$
declare c public.store_coupons%rowtype; d numeric;
begin
  if p_order_total is null or p_order_total <= 0 then raise exception 'invalid order total'; end if;
  select * into c from public.store_coupons
  where upper(code) = upper(trim(p_code)) and active = true
    and starts_at <= now() and (expires_at is null or expires_at > now())
    and (max_uses is null or uses_count < max_uses)
  limit 1;
  if not found then raise exception 'coupon is invalid or expired'; end if;
  if p_order_total < c.min_order then raise exception 'minimum order not reached'; end if;
  d := case when c.discount_type = 'percent' then round(p_order_total * c.discount_value / 100, 2)
            else least(p_order_total, c.discount_value) end;
  return query select c.id, c.code, c.discount_type, c.discount_value, d, greatest(0,p_order_total-d);
end;
$$;
revoke all on function public.validate_store_coupon(text,numeric) from public;
grant execute on function public.validate_store_coupon(text,numeric) to authenticated;
