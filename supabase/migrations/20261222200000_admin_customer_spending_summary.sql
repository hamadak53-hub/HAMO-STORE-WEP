-- Admin-only lifetime spending summary for registered HAMO STORE customers.
create or replace function public.admin_list_customer_spending()
returns table (
  user_id uuid,
  total_spent numeric,
  completed_orders bigint,
  last_purchase_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    coalesce(sum(
      case when o.status = 'completed' then
        coalesce(nullif(regexp_replace(o.price_label, '[^0-9.]', '', 'g'), '')::numeric, 0)
      else 0 end
    ), 0)::numeric as total_spent,
    count(o.id) filter (where o.status = 'completed') as completed_orders,
    max(o.created_at) filter (where o.status = 'completed') as last_purchase_at
  from auth.users as u
  left join public.store_orders as o on o.user_id = u.id
  where exists (
    select 1 from public.store_admins as a
    where a.user_id = (select auth.uid())
  )
  group by u.id;
$$;

revoke all on function public.admin_list_customer_spending() from public;
revoke all on function public.admin_list_customer_spending() from anon;
grant execute on function public.admin_list_customer_spending() to authenticated;
