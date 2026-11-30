-- HAMO STORE customer support tickets and threaded messages
create table if not exists public.store_support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(trim(subject)) between 3 and 160),
  status text not null default 'open' check (status in ('open','answered','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.store_support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.store_support_tickets(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists store_support_tickets_user_created_idx on public.store_support_tickets(user_id, created_at desc);
create index if not exists store_support_messages_ticket_created_idx on public.store_support_messages(ticket_id, created_at asc);
alter table public.store_support_tickets enable row level security;
alter table public.store_support_messages enable row level security;
grant select, insert, update on public.store_support_tickets to authenticated;
grant select, insert on public.store_support_messages to authenticated;
drop policy if exists "Support tickets visible to owner and admins" on public.store_support_tickets;
create policy "Support tickets visible to owner and admins" on public.store_support_tickets for select to authenticated using (auth.uid() = user_id or public.is_store_admin());
drop policy if exists "Customers create own support tickets" on public.store_support_tickets;
create policy "Customers create own support tickets" on public.store_support_tickets for insert to authenticated with check (auth.uid() = user_id and status = 'open');
drop policy if exists "Admins update support tickets" on public.store_support_tickets;
create policy "Admins update support tickets" on public.store_support_tickets for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
drop policy if exists "Messages visible to ticket owner and admins" on public.store_support_messages;
create policy "Messages visible to ticket owner and admins" on public.store_support_messages for select to authenticated using (
  public.is_store_admin() or exists (
    select 1 from public.store_support_tickets t where t.id = ticket_id and t.user_id = auth.uid()
  )
);
drop policy if exists "Ticket participants can send messages" on public.store_support_messages;
create policy "Ticket participants can send messages" on public.store_support_messages for insert to authenticated with check (
  sender_id = auth.uid() and exists (
    select 1 from public.store_support_tickets t
    where t.id = ticket_id and (t.user_id = auth.uid() or public.is_store_admin()) and t.status <> 'closed'
  )
);
create or replace function public.set_store_support_ticket_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  update public.store_support_tickets set updated_at = now() where id = new.ticket_id;
  return new;
end;
$$;
drop trigger if exists store_support_message_touch_ticket on public.store_support_messages;
create trigger store_support_message_touch_ticket after insert on public.store_support_messages
for each row execute function public.set_store_support_ticket_updated_at();
