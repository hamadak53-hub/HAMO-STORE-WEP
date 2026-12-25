-- Customer self-service refill and cancellation for SMMFedex orders.
alter table public.store_orders
  add column if not exists refill_action_status text,
  add column if not exists cancel_action_status text,
  add column if not exists refill_action_message text,
  add column if not exists cancel_action_message text;

create or replace function public.begin_customer_smmfedex_action(p_order_id uuid,p_action text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_order public.store_orders%rowtype; v_allowed boolean;
begin
 if auth.uid() is null or p_action not in ('refill','cancel') then raise exception 'invalid action'; end if;
 select * into v_order from public.store_orders where id=p_order_id and user_id=auth.uid() and provider='smmfedex' for update;
 if not found or v_order.provider_order_id is null then raise exception 'order not found'; end if;
 if lower(coalesce(v_order.provider_status,v_order.status,'')) in ('completed','complete','cancelled','canceled','rejected','failed','refunded') then raise exception 'order is not eligible'; end if;
 select case when p_action='refill' then coalesce(provider_refill,false) else coalesce(provider_cancel,false) end
 into v_allowed from public.store_services where provider='smmfedex' and provider_service_id=v_order.provider_service_id and active=true limit 1;
 if not coalesce(v_allowed,false) then raise exception 'action is not supported for this service'; end if;
 if p_action='refill' then
   if v_order.refill_action_status in ('processing','submitted','success') then raise exception 'refill already requested'; end if;
   update public.store_orders set refill_action_status='processing',refill_action_message=null where id=p_order_id;
 else
   if v_order.cancel_action_status in ('processing','submitted','success') then raise exception 'cancellation already requested'; end if;
   update public.store_orders set cancel_action_status='processing',cancel_action_message=null where id=p_order_id;
 end if;
 return true;
end; $$;

create or replace function public.finish_customer_smmfedex_action(p_order_id uuid,p_action text,p_success boolean,p_message text default null)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_action not in ('refill','cancel') then raise exception 'invalid action'; end if;
 if not exists(select 1 from public.store_orders where id=p_order_id and user_id=auth.uid() and provider='smmfedex') then raise exception 'order not found'; end if;
 if p_action='refill' then
   update public.store_orders set refill_action_status=case when p_success then 'submitted' else 'failed' end,refill_action_message=left(p_message,400) where id=p_order_id and refill_action_status='processing';
 else
   update public.store_orders set cancel_action_status=case when p_success then 'success' else 'failed' end,cancel_action_message=left(p_message,400),status=case when p_success then 'cancelled' else status end,provider_status=case when p_success then 'Canceled' else provider_status end where id=p_order_id and cancel_action_status='processing';
 end if;
 return found;
end; $$;
revoke all on function public.begin_customer_smmfedex_action(uuid,text) from public,anon;
revoke all on function public.finish_customer_smmfedex_action(uuid,text,boolean,text) from public,anon;
grant execute on function public.begin_customer_smmfedex_action(uuid,text) to authenticated;
grant execute on function public.finish_customer_smmfedex_action(uuid,text,boolean,text) to authenticated;
