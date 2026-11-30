-- Notifications for new HAMO STORE support messages
create table if not exists public.store_support_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  ticket_id uuid not null references public.store_support_tickets(id) on delete cascade,
  message_id uuid not null references public.store_support_messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique(recipient_id, message_id)
);
create index if not exists store_support_notifications_recipient_idx
  on public.store_support_notifications(recipient_id, read_at, created_at desc);
alter table public.store_support_notifications enable row level security;
grant select, update on public.store_support_notifications to authenticated;
drop policy if exists "Users read their own support notifications" on public.store_support_notifications;
create policy "Users read their own support notifications"
  on public.store_support_notifications for select to authenticated
  using (recipient_id = auth.uid());
drop policy if exists "Users mark their own support notifications read" on public.store_support_notifications;
create policy "Users mark their own support notifications read"
  on public.store_support_notifications for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create or replace function public.notify_store_support_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ticket_owner uuid;
  sender_is_admin boolean;
begin
  select t.user_id into ticket_owner
  from public.store_support_tickets t where t.id = new.ticket_id;
  select exists(select 1 from public.store_admins a where a.user_id = new.sender_id)
    into sender_is_admin;

  if sender_is_admin then
    insert into public.store_support_notifications(recipient_id, ticket_id, message_id)
    values(ticket_owner, new.ticket_id, new.id)
    on conflict (recipient_id, message_id) do nothing;
  else
    insert into public.store_support_notifications(recipient_id, ticket_id, message_id)
    select a.user_id, new.ticket_id, new.id
    from public.store_admins a
    where a.user_id <> new.sender_id
    on conflict (recipient_id, message_id) do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists store_support_message_notify on public.store_support_messages;
create trigger store_support_message_notify
after insert on public.store_support_messages
for each row execute function public.notify_store_support_message();
