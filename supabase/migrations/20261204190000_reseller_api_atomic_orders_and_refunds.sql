create unique index if not exists store_reseller_transactions_idempotency_uidx on public.store_reseller_transactions(reseller_id,idempotency_key) where idempotency_key is not null;
create or replace function public.create_store_reseller_order(p_reseller_id uuid,p_service_id uuid,p_link text,p_quantity integer,p_idempotency_key text,p_request_hash text) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_reseller public.store_resellers%rowtype; v_service public.store_services%rowtype; v_price numeric; v_total numeric; v_balance numeric; v_order_id uuid; v_order_number bigint; v_existing public.store_reseller_api_requests%rowtype; v_response jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service_role required'; end if;
 if p_reseller_id is null or p_service_id is null or nullif(trim(p_link),'') is null or length(p_link)>2048 or p_quantity is null or p_quantity<1 or p_quantity>10000000 or length(coalesce(p_idempotency_key,''))<8 or length(p_idempotency_key)>128 or length(coalesce(p_request_hash,''))<>64 then raise exception 'invalid reseller order input'; end if;
 select * into v_reseller from public.store_resellers where id=p_reseller_id for update;
 if not found or v_reseller.status<>'approved' then raise exception 'reseller is not approved'; end if;
 select * into v_existing from public.store_reseller_api_requests where reseller_id=p_reseller_id and idempotency_key=p_idempotency_key for update;
 if found then if v_existing.request_hash<>p_request_hash then raise exception 'idempotency key already used with different request'; end if; if v_existing.response_json is not null then return v_existing.response_json; end if; raise exception 'request is being processed'; end if;
 select * into v_service from public.store_services where id=p_service_id and active=true;
 if not found then raise exception 'service is unavailable'; end if;
 if v_service.provider is distinct from 'drd3m' or v_service.provider_type is distinct from 'Default' or nullif(v_service.provider_service_id,'') is null then raise exception 'service is not enabled for reseller API automation'; end if;
 if p_quantity<coalesce(v_service.provider_min,1) or p_quantity>coalesce(v_service.provider_max,10000000) then raise exception 'quantity outside service limits'; end if;
 select price into v_price from public.store_reseller_pricing where reseller_id=p_reseller_id and service_id=p_service_id and active=true;
 if not found or v_price<=0 then raise exception 'reseller price is not configured for this service'; end if;
 v_total:=round(v_price*p_quantity/1000.0,2); if v_total<=0 then raise exception 'calculated order amount is invalid'; end if;
 select coalesce(sum(amount),0) into v_balance from public.store_reseller_transactions where reseller_id=p_reseller_id;
 if v_balance<v_total then raise exception 'insufficient reseller balance; required %, available %',v_total,v_balance; end if;
 insert into public.store_orders(user_id,reseller_id,customer_name,customer_phone,service,package_name,price_label,account_identifier,quantity,provider,provider_service_id,status,automation_status)
 values(v_reseller.user_id,p_reseller_id,v_reseller.display_name,v_reseller.contact_phone,v_service.name,v_service.package_name,to_char(v_total,'FM999999990.00')||' جنيه',trim(p_link),p_quantity,v_service.provider,v_service.provider_service_id,'pending','queued')
 returning id,order_number into v_order_id,v_order_number;
 insert into public.store_reseller_transactions(reseller_id,amount,transaction_type,reference_order_id,idempotency_key,description)
 values(p_reseller_id,-v_total,'debit',v_order_id,'debit:'||p_idempotency_key,'طلب API رقم '||coalesce(v_order_number::text,v_order_id::text));
 v_response:=jsonb_build_object('success',true,'order',v_order_number,'order_id',v_order_id,'service',v_service.id,'charge',v_total,'currency','EGP','status','pending');
 insert into public.store_reseller_api_requests(reseller_id,idempotency_key,action,request_hash,response_json,store_order_id) values(p_reseller_id,p_idempotency_key,'add',p_request_hash,v_response,v_order_id);
 return v_response;
end; $$;
create or replace function public.refund_store_reseller_order(p_order_id uuid,p_reason text default 'Provider rejected order') returns boolean language plpgsql security definer set search_path='' as $$
declare v_order public.store_orders%rowtype; v_debit numeric;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service_role required'; end if;
 select * into v_order from public.store_orders where id=p_order_id for update;
 if not found or v_order.reseller_id is null then raise exception 'reseller order not found'; end if;
 if v_order.status not in ('pending','failed') then return false; end if;
 select -amount into v_debit from public.store_reseller_transactions where reseller_id=v_order.reseller_id and reference_order_id=p_order_id and transaction_type='debit' limit 1;
 if not found or v_debit<=0 then raise exception 'reseller debit not found'; end if;
 insert into public.store_reseller_transactions(reseller_id,amount,transaction_type,reference_order_id,idempotency_key,description) values(v_order.reseller_id,v_debit,'refund',p_order_id,'refund:'||p_order_id::text,left(coalesce(p_reason,'Provider rejected order'),200)) on conflict (reseller_id,idempotency_key) where idempotency_key is not null do nothing;
 update public.store_orders set status='failed',provider_status='rejected',automation_status='failed' where id=p_order_id;
 return true;
end; $$;
revoke all on function public.create_store_reseller_order(uuid,uuid,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.create_store_reseller_order(uuid,uuid,text,integer,text,text) to service_role;
revoke all on function public.refund_store_reseller_order(uuid,text) from public,anon,authenticated;
grant execute on function public.refund_store_reseller_order(uuid,text) to service_role;
