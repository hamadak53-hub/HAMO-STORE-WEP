-- HAMO STORE secure coupon checkout.
-- Safe to run even if migration 007 has not been applied yet.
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
alter table public.store_coupons enable row level security;
grant select, insert, update, delete on public.store_coupons to authenticated;
drop policy if exists "Admins manage store coupons" on public.store_coupons;
create policy "Admins manage store coupons" on public.store_coupons
for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

create or replace function public.preview_store_coupon(p_code text,p_service text,p_package_name text)
returns table(code text,discount_amount numeric,final_total numeric)
language plpgsql security definer set search_path = '' as $$
declare c public.store_coupons%rowtype; v_price numeric; v_discount numeric;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select s.price into v_price from public.store_services s
  where s.name=p_service and s.package_name=p_package_name and s.active=true limit 1;
  if not found then raise exception 'package unavailable'; end if;
  select * into c from public.store_coupons
  where upper(store_coupons.code)=upper(trim(p_code)) and active=true
    and starts_at<=now() and (expires_at is null or expires_at>now())
    and (max_uses is null or uses_count<max_uses)
  limit 1;
  if not found then raise exception 'coupon invalid or expired'; end if;
  if v_price<c.min_order then raise exception 'minimum order not reached'; end if;
  v_discount:=case when c.discount_type='percent' then round(v_price*c.discount_value/100,2)
                   else least(v_price,c.discount_value) end;
  return query select c.code,v_discount,greatest(0,v_price-v_discount);
end;
$$;

create or replace function public.create_store_order_with_coupon(
  p_customer_name text,p_customer_phone text,p_service text,p_package_name text,
  p_account_identifier text,p_notes text default null,p_coupon_code text default null
)
returns table(order_id uuid,final_total numeric,discount_amount numeric,coupon_code text)
language plpgsql security definer set search_path = '' as $$
declare v_user uuid; v_price numeric; v_discount numeric:=0; v_final numeric;
        v_coupon public.store_coupons%rowtype; v_code text:=null; v_order_id uuid;
begin
  v_user:=auth.uid();
  if v_user is null then raise exception 'login required'; end if;
  if coalesce(trim(p_customer_name),'')='' or coalesce(trim(p_customer_phone),'')='' or
     coalesce(trim(p_account_identifier),'')='' then raise exception 'required order fields missing'; end if;
  select s.price into v_price from public.store_services s
  where s.name=p_service and s.package_name=p_package_name and s.active=true limit 1;
  if not found then raise exception 'package unavailable'; end if;

  if nullif(trim(p_coupon_code),'') is not null then
    select * into v_coupon from public.store_coupons
    where upper(code)=upper(trim(p_coupon_code))
    for update;
    if not found or not v_coupon.active or v_coupon.starts_at>now() or
       (v_coupon.expires_at is not null and v_coupon.expires_at<=now()) or
       (v_coupon.max_uses is not null and v_coupon.uses_count>=v_coupon.max_uses) then
      raise exception 'coupon invalid or expired';
    end if;
    if v_price<v_coupon.min_order then raise exception 'minimum order not reached'; end if;
    v_discount:=case when v_coupon.discount_type='percent' then round(v_price*v_coupon.discount_value/100,2)
                     else least(v_price,v_coupon.discount_value) end;
    v_code:=v_coupon.code;
    update public.store_coupons set uses_count=uses_count+1 where id=v_coupon.id;
  end if;
  v_final:=greatest(0,v_price-v_discount);
  insert into public.store_orders(user_id,customer_name,customer_phone,service,package_name,
    price_label,account_identifier,notes)
  values(v_user,trim(p_customer_name),trim(p_customer_phone),p_service,p_package_name,
    to_char(v_final,'FM999999990.00')||' جنيه',trim(p_account_identifier),nullif(trim(p_notes),''))
  returning id into v_order_id;
  return query select v_order_id,v_final,v_discount,v_code;
end;
$$;
revoke all on function public.preview_store_coupon(text,text,text) from public;
revoke all on function public.create_store_order_with_coupon(text,text,text,text,text,text,text) from public;
grant execute on function public.preview_store_coupon(text,text,text) to authenticated;
grant execute on function public.create_store_order_with_coupon(text,text,text,text,text,text,text) to authenticated;
