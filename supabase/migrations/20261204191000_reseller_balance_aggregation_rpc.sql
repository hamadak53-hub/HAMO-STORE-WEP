create or replace function public.get_store_reseller_balance(p_reseller_id uuid) returns numeric language plpgsql security definer set search_path='' as $$
declare v_balance numeric;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service_role required'; end if;
 if not exists(select 1 from public.store_resellers where id=p_reseller_id) then raise exception 'reseller not found'; end if;
 select coalesce(sum(amount),0) into v_balance from public.store_reseller_transactions where reseller_id=p_reseller_id;
 return round(v_balance,2);
end; $$;
revoke all on function public.get_store_reseller_balance(uuid) from public,anon,authenticated;
grant execute on function public.get_store_reseller_balance(uuid) to service_role;