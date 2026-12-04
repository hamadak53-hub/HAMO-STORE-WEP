create or replace function public.admin_credit_store_reseller(p_reseller_id uuid,p_amount numeric,p_description text,p_idempotency_key text,p_admin_user_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_reseller public.store_resellers%rowtype; v_existing public.store_reseller_transactions%rowtype; v_tx public.store_reseller_transactions%rowtype;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service_role required'; end if;
 if not exists(select 1 from public.store_admins where user_id=p_admin_user_id) then raise exception 'admin access required'; end if;
 if p_amount is null or p_amount<=0 or p_amount>1000000 or length(coalesce(p_idempotency_key,''))<8 or length(p_idempotency_key)>128 then raise exception 'invalid credit input'; end if;
 select * into v_reseller from public.store_resellers where id=p_reseller_id for update;
 if not found or v_reseller.status<>'approved' then raise exception 'approved reseller not found'; end if;
 select * into v_existing from public.store_reseller_transactions where reseller_id=p_reseller_id and idempotency_key=p_idempotency_key;
 if found then return jsonb_build_object('id',v_existing.id,'amount',v_existing.amount,'duplicate',true); end if;
 insert into public.store_reseller_transactions(reseller_id,amount,transaction_type,idempotency_key,description,created_by) values(p_reseller_id,round(p_amount,2),'credit',p_idempotency_key,left(coalesce(p_description,'Reseller balance credit'),180),p_admin_user_id) returning * into v_tx;
 return jsonb_build_object('id',v_tx.id,'amount',v_tx.amount,'duplicate',false);
end; $$;
revoke all on function public.admin_credit_store_reseller(uuid,numeric,text,text,uuid) from public,anon,authenticated;
grant execute on function public.admin_credit_store_reseller(uuid,numeric,text,text,uuid) to service_role;
