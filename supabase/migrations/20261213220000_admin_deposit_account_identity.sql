create or replace function public.admin_list_store_deposits()
returns table (
  id uuid,
  user_id uuid,
  amount numeric,
  payment_method text,
  sender_name text,
  transfer_reference text,
  customer_note text,
  status text,
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz,
  receipt_path text,
  customer_name text,
  customer_email text,
  customer_phone text
)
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
  select d.id, d.user_id, d.amount, d.payment_method, d.sender_name,
         d.transfer_reference, d.customer_note, d.status, d.admin_note,
         d.reviewed_at, d.created_at, d.receipt_path,
         coalesce(u.raw_user_meta_data->>'full_name',
                  u.raw_user_meta_data->>'name', p.full_name),
         u.email::text,
         coalesce(u.raw_user_meta_data->>'phone',
                  u.raw_user_meta_data->>'phone_number', u.phone, p.phone)
  from public.store_deposits d
  join auth.users u on u.id = d.user_id
  left join public.profiles p on p.id = d.user_id
  order by d.created_at desc
  limit 200;
end;
$$;

revoke all on function public.admin_list_store_deposits() from public, anon;
grant execute on function public.admin_list_store_deposits() to authenticated;