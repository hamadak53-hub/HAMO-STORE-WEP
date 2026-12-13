-- Admin-only manual customer wallet credits and balance listing.
create or replace function public.admin_list_customer_wallet_balances()
returns table (user_id uuid, balance numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_store_admin() then
    raise exception 'not authorized';
  end if;

  return query
  select u.id,
         round(coalesce(sum(t.amount), 0), 2) as balance
  from auth.users as u
  left join public.store_wallet_transactions as t on t.user_id = u.id
  group by u.id;
end;
$$;

create or replace function public.admin_add_store_wallet_credit(
  p_user_id uuid,
  p_amount numeric,
  p_description text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reference_id uuid := gen_random_uuid();
  v_tx public.store_wallet_transactions%rowtype;
begin
  if not public.is_store_admin() then
    raise exception 'not authorized';
  end if;
  if p_user_id is null or p_amount is null or p_amount <= 0 or p_amount > 1000000 then
    raise exception 'invalid credit input';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'customer not found';
  end if;

  insert into public.store_wallet_transactions
    (user_id, amount, transaction_type, reference_id, description)
  values
    (p_user_id, round(p_amount, 2), 'adjustment', v_reference_id,
     left(coalesce(nullif(trim(p_description), ''), 'إضافة رصيد يدوية من الإدارة'), 180))
  returning * into v_tx;

  insert into public.store_wallet_notifications
    (user_id, title, message, amount, reference_id)
  values
    (p_user_id, 'تم إضافة رصيد لمحفظتك',
     'تم إضافة ' || to_char(v_tx.amount, 'FM999999990.00') || ' جنيه إلى رصيدك بواسطة إدارة HAMO STORE.',
     v_tx.amount, v_reference_id);

  return jsonb_build_object(
    'transaction_id', v_tx.id,
    'reference_id', v_reference_id,
    'user_id', p_user_id,
    'amount', v_tx.amount
  );
end;
$$;

revoke all on function public.admin_list_customer_wallet_balances() from public, anon;
revoke all on function public.admin_add_store_wallet_credit(uuid, numeric, text) from public, anon;
grant execute on function public.admin_list_customer_wallet_balances() to authenticated;
grant execute on function public.admin_add_store_wallet_credit(uuid, numeric, text) to authenticated;
