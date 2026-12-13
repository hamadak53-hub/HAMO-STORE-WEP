create table if not exists public.store_admin_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.store_admin_push_subscriptions enable row level security;
drop policy if exists "Admins manage own push subscriptions" on public.store_admin_push_subscriptions;
create policy "Admins manage own push subscriptions"
on public.store_admin_push_subscriptions
for all to authenticated
using (public.is_store_admin() and user_id = auth.uid())
with check (public.is_store_admin() and user_id = auth.uid());

create or replace function public.save_store_admin_push_subscription(p_subscription jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_endpoint text := p_subscription->>'endpoint';
begin
  if auth.uid() is null or not public.is_store_admin() then raise exception 'admin access required'; end if;
  if v_endpoint is null or length(v_endpoint) < 20 or p_subscription->'keys'->>'p256dh' is null or p_subscription->'keys'->>'auth' is null then raise exception 'invalid push subscription'; end if;
  insert into public.store_admin_push_subscriptions(user_id, endpoint, subscription)
  values (auth.uid(), v_endpoint, p_subscription)
  on conflict (endpoint) do update set user_id = excluded.user_id, subscription = excluded.subscription, updated_at = now();
end;
$$;

create or replace function public.delete_store_admin_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_store_admin() then raise exception 'admin access required'; end if;
  delete from public.store_admin_push_subscriptions where user_id = auth.uid() and endpoint = p_endpoint;
end;
$$;

revoke all on function public.save_store_admin_push_subscription(jsonb) from public;
revoke all on function public.delete_store_admin_push_subscription(text) from public;
grant execute on function public.save_store_admin_push_subscription(jsonb) to authenticated;
grant execute on function public.delete_store_admin_push_subscription(text) to authenticated;