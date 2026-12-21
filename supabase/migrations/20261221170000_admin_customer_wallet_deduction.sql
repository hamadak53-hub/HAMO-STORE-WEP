-- Admin-only customer wallet deductions with balance protection.
create or replace function public.admin_deduct_store_wallet_balance(
  p_user_id uuid,
  p_amount numeric,
  p_description text default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_reference_id uuid := gen_random_uuid();
  v_tx public.store_wallet_transactions%rowtype;
  v_balance numeric(14,2);
begin
  if not public.is_store_admin() then raise exception 'not authorized'; end if;
  if p_user_id is null or p_amount is null or p_amount <= 0 or p_amount > 1000000 then
    raise exception 'invalid deduction input';
  end if;
  perform 1 from auth.users where id = p_user_id for update;
  if not found then raise exception 'customer not found'; end if;
  select round(coalesce(sum(t.amount),0),2) into v_balance
  from public.store_wallet_transactions t where t.user_id=p_user_id;
  if round(p_amount,2)>v_balance then raise exception 'insufficient wallet balance'; end if;
  insert into public.store_wallet_transactions(user_id,amount,transaction_type,reference_id,description)
  values(p_user_id,-round(p_amount,2),'adjustment',v_reference_id,
    left(coalesce(nullif(trim(p_description),''),'خصم رصيد يدوي من الإدارة'),180))
  returning * into v_tx;
  insert into public.store_wallet_notifications(user_id,title,message,amount,reference_id)
  values(p_user_id,'تم تحديث رصيد محفظتك','تم تحديث رصيد محفظتك.',v_tx.amount,v_reference_id);
  return jsonb_build_object('transaction_id',v_tx.id,'reference_id',v_reference_id,'user_id',p_user_id,
    'amount',abs(v_tx.amount),'balance_after',round(v_balance-abs(v_tx.amount),2));
end;
$$;
revoke all on function public.admin_deduct_store_wallet_balance(uuid,numeric,text) from public,anon;
grant execute on function public.admin_deduct_store_wallet_balance(uuid,numeric,text) to authenticated;
