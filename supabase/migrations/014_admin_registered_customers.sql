-- Only store admins can view registered customer contact details.
create or replace function public.admin_list_registered_customers()
returns table (user_id uuid, email text, full_name text, phone text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select u.id, u.email::text,
    coalesce(p.full_name, u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
    coalesce(p.phone, u.phone, u.raw_user_meta_data ->> 'phone', u.raw_user_meta_data ->> 'phone_number'),
    u.created_at
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  where exists (select 1 from public.store_admins as a where a.user_id = (select auth.uid()))
  order by u.created_at desc;
$$;
revoke all on function public.admin_list_registered_customers() from public;
revoke all on function public.admin_list_registered_customers() from anon;
grant execute on function public.admin_list_registered_customers() to authenticated;
