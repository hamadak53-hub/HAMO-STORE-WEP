-- Atomically claim smmfedex orders before provider submission.
-- The gateway authenticates with the signed-in user's JWT plus the internal
-- gateway secret (same pattern as complete_smmfedex_order). The order id is
-- the stable idempotency key, and the guard table allows one claim per order.

create or replace function public.claim_smmfedex_submission(
  p_order_id uuid,
  p_gateway_secret text
)
returns table(claimed boolean, current_state text, provider_order_id text)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  inserted_id uuid;
  v_order public.store_orders%rowtype;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if not exists (
    select 1 from private.store_gateway_config c
    where c.id = true
      and c.internal_secret_hash = encode(extensions.digest(convert_to(coalesce(p_gateway_secret, ''), 'UTF8'), 'sha256'), 'hex')
  ) then
    raise exception 'trusted gateway required' using errcode = '42501';
  end if;

  select * into v_order
  from public.store_orders
  where id = p_order_id
  for update;

  if not found then raise exception 'order not found'; end if;
  if v_order.user_id <> auth.uid() or v_order.provider <> 'smmfedex' then
    raise exception 'order not found';
  end if;
  if v_order.status in ('rejected', 'cancelled', 'canceled') then
    raise exception 'order is not eligible for provider submission';
  end if;
  if v_order.provider_order_id is not null then
    return query select false, 'submitted'::text, v_order.provider_order_id;
    return;
  end if;
  if v_order.automation_status is distinct from 'queued' then
    return query
      select false, coalesce(g.state, v_order.automation_status), g.provider_order_id
      from public.store_provider_submission_guard g
      where g.store_order_id = p_order_id;
    if not found then
      return query select false, v_order.automation_status, null::text;
    end if;
    return;
  end if;

  insert into public.store_provider_submission_guard
    (store_order_id, idempotency_key, provider, state)
  values
    (p_order_id, p_order_id, 'smmfedex', 'claimed')
  on conflict do nothing
  returning store_order_id into inserted_id;

  if inserted_id is not null then
    update public.store_orders
       set automation_status = 'submitting'
     where id = p_order_id;
    return query select true, 'claimed'::text, null::text;
  else
    return query
      select false, g.state, g.provider_order_id
      from public.store_provider_submission_guard g
      where g.store_order_id = p_order_id
      limit 1;
  end if;
end;
$function$;

revoke all on function public.claim_smmfedex_submission(uuid, text) from public, anon;
grant execute on function public.claim_smmfedex_submission(uuid, text) to authenticated;

-- Completion, failure and unknown marking must accept the claimed
-- 'submitting' state as well as the legacy 'queued' state, and keep the
-- guard row in step. Bodies are otherwise unchanged from production.

create or replace function public.complete_smmfedex_order(
  p_order_id uuid, p_provider_order_id text, p_provider_charge numeric,
  p_provider_status text, p_gateway_secret text
)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_count integer;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if not exists (select 1 from private.store_gateway_config c where c.id = true and c.internal_secret_hash = encode(extensions.digest(convert_to(coalesce(p_gateway_secret, ''), 'UTF8'), 'sha256'), 'hex')) then
    raise exception 'trusted gateway required' using errcode = '42501';
  end if;
  if nullif(trim(coalesce(p_provider_order_id, '')), '') is null then raise exception 'provider order ID required'; end if;
  update public.store_orders
     set provider_order_id = trim(p_provider_order_id), provider_charge = p_provider_charge,
         provider_currency = 'EGP', provider_status = coalesce(nullif(trim(p_provider_status), ''), 'Pending'),
         provider_submitted_at = now(), automation_status = 'submitted', status = 'processing'
   where id = p_order_id and user_id = auth.uid() and provider = 'smmfedex'
     and provider_order_id is null and automation_status in ('queued', 'submitting');
  get diagnostics v_count = row_count;
  if v_count = 1 then
    update public.store_provider_submission_guard
       set state = 'submitted', provider_order_id = trim(p_provider_order_id), updated_at = now()
     where store_order_id = p_order_id;
  end if;
  return v_count = 1;
end;
$function$;

create or replace function public.fail_smmfedex_order(
  p_order_id uuid, p_error text, p_gateway_secret text
)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_order public.store_orders%rowtype; v_amount numeric;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if not exists (select 1 from private.store_gateway_config c where c.id = true and c.internal_secret_hash = encode(extensions.digest(convert_to(coalesce(p_gateway_secret, ''), 'UTF8'), 'sha256'), 'hex')) then
    raise exception 'trusted gateway required' using errcode = '42501';
  end if;
  select * into v_order from public.store_orders
   where id = p_order_id and user_id = auth.uid() and provider = 'smmfedex' for update;
  if not found then raise exception 'order not found'; end if;
  if v_order.provider_order_id is not null or v_order.automation_status not in ('queued', 'submitting') then
    return false;
  end if;
  v_amount := coalesce(nullif(regexp_replace(coalesce(v_order.price_label, ''), '[^0-9.]', '', 'g'), '')::numeric, 0);
  update public.store_orders
     set status = 'rejected', automation_status = 'failed',
         provider_status = left(coalesce(p_error, 'Supplier rejected order'), 500)
   where id = p_order_id;
  update public.store_provider_submission_guard
     set state = 'failed_safe', last_error = left(coalesce(p_error, 'Supplier rejected order'), 500), updated_at = now()
   where store_order_id = p_order_id;
  if v_amount > 0 and not exists (
    select 1 from public.store_wallet_transactions
     where reference_id = p_order_id and transaction_type = 'refund'
  ) then
    insert into public.store_wallet_transactions (user_id, amount, transaction_type, reference_id, description)
    values (v_order.user_id, v_amount, 'refund', p_order_id, 'استرداد تلقائي لطلب مورد لم يتم قبوله');
  end if;
  return true;
end;
$function$;

create or replace function public.mark_smmfedex_order_unknown(
  p_order_id uuid, p_error text, p_gateway_secret text
)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_count integer;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if not exists (select 1 from private.store_gateway_config c where c.id = true and c.internal_secret_hash = encode(extensions.digest(convert_to(coalesce(p_gateway_secret, ''), 'UTF8'), 'sha256'), 'hex')) then
    raise exception 'trusted gateway required' using errcode = '42501';
  end if;
  update public.store_orders
     set automation_status = 'submission_unknown',
         provider_status = left(coalesce(p_error, 'Supplier response unknown'), 500),
         status = 'processing'
   where id = p_order_id and user_id = auth.uid() and provider = 'smmfedex'
     and provider_order_id is null and automation_status in ('queued', 'submitting');
  get diagnostics v_count = row_count;
  if v_count = 1 then
    update public.store_provider_submission_guard
       set state = 'unknown', last_error = left(coalesce(p_error, 'Supplier response unknown'), 500), updated_at = now()
     where store_order_id = p_order_id;
  end if;
  return v_count = 1;
end;
$function$;

create or replace function public.complete_admin_direct_smmfedex_order(
  p_order_id uuid, p_provider_order_id text, p_provider_charge numeric default null,
  p_provider_currency text default 'USD', p_provider_status text default 'Pending'
)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_count integer;
begin
  if auth.uid() is null or not public.is_store_admin() then raise exception 'admin access required'; end if;
  update public.store_orders
     set provider_order_id = trim(p_provider_order_id), provider_charge = p_provider_charge,
         provider_currency = coalesce(nullif(trim(p_provider_currency), ''), 'USD'),
         provider_status = coalesce(nullif(trim(p_provider_status), ''), 'Pending'),
         provider_submitted_at = now(), automation_status = 'submitted', status = 'processing',
         price_label = case when p_provider_charge is null then 'تكلفة المورد غير مؤكدة'
           else 'تكلفة المورد: ' || to_char(p_provider_charge, 'FM999999990.000000') || ' ' || coalesce(nullif(trim(p_provider_currency), ''), 'USD') end
   where id = p_order_id and user_id = auth.uid() and is_admin_direct = true
     and provider = 'smmfedex' and provider_order_id is null
     and automation_status in ('queued', 'submitting');
  get diagnostics v_count = row_count;
  if v_count = 1 then
    update public.store_provider_submission_guard
       set state = 'submitted', provider_order_id = trim(p_provider_order_id), updated_at = now()
     where store_order_id = p_order_id;
  end if;
  return v_count = 1;
end;
$function$;

-- The gateway already calls this overload with the internal secret.
create or replace function public.fail_admin_direct_smmfedex_order(
  p_order_id uuid, p_error text, p_gateway_secret text
)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_count integer;
begin
  if auth.uid() is null or not public.is_store_admin() then raise exception 'admin access required'; end if;
  if not exists (select 1 from private.store_gateway_config c where c.id = true and c.internal_secret_hash = encode(extensions.digest(convert_to(coalesce(p_gateway_secret, ''), 'UTF8'), 'sha256'), 'hex')) then
    raise exception 'trusted gateway required' using errcode = '42501';
  end if;
  update public.store_orders
     set status = 'rejected', automation_status = 'failed',
         provider_status = left(coalesce(p_error, 'Supplier rejected order'), 450)
   where id = p_order_id and user_id = auth.uid() and is_admin_direct = true
     and provider = 'smmfedex' and provider_order_id is null
     and automation_status in ('queued', 'submitting');
  get diagnostics v_count = row_count;
  if v_count = 1 then
    update public.store_provider_submission_guard
       set state = 'failed_safe', last_error = left(coalesce(p_error, 'Supplier rejected order'), 450), updated_at = now()
     where store_order_id = p_order_id;
  end if;
  return v_count = 1;
end;
$function$;

revoke all on function public.fail_admin_direct_smmfedex_order(uuid, text, text) from public, anon;
grant execute on function public.fail_admin_direct_smmfedex_order(uuid, text, text) to authenticated;

create or replace function public.mark_admin_direct_smmfedex_unknown(
  p_order_id uuid, p_error text
)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_count integer;
begin
  if auth.uid() is null or not public.is_store_admin() then raise exception 'admin access required'; end if;
  update public.store_orders
     set status = 'processing', automation_status = 'unknown',
         provider_status = left(coalesce(p_error, 'Supplier response unknown'), 450)
   where id = p_order_id and user_id = auth.uid() and is_admin_direct = true
     and provider = 'smmfedex' and provider_order_id is null
     and automation_status in ('queued', 'submitting');
  get diagnostics v_count = row_count;
  if v_count = 1 then
    update public.store_provider_submission_guard
       set state = 'unknown', last_error = left(coalesce(p_error, 'Supplier response unknown'), 450), updated_at = now()
     where store_order_id = p_order_id;
  end if;
  return v_count = 1;
end;
$function$;
