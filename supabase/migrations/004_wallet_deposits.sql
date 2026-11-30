-- HAMO STORE wallet ledger and manual deposit review
create table if not exists public.store_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null,
  sender_name text not null,
  transfer_reference text not null,
  customer_note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.store_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12,2) not null,
  transaction_type text not null check (transaction_type in ('deposit','purchase','refund','adjustment')),
  reference_id uuid,
  description text,
  created_at timestamptz not null default now(),
  unique(transaction_type, reference_id)
);
alter table public.store_deposits enable row level security;
alter table public.store_wallet_transactions enable row level security;
grant select, insert on public.store_deposits to authenticated;
grant select on public.store_wallet_transactions to authenticated;
drop policy if exists "Customers can read own deposits" on public.store_deposits;
create policy "Customers can read own deposits" on public.store_deposits for select to authenticated using ((select auth.uid()) = user_id or (select public.is_store_admin()));
drop policy if exists "Customers can submit own deposit requests" on public.store_deposits;
create policy "Customers can submit own deposit requests" on public.store_deposits for insert to authenticated with check ((select auth.uid()) = user_id and status = 'pending');
drop policy if exists "Admins can read wallet ledger" on public.store_wallet_transactions;
create policy "Admins can read wallet ledger" on public.store_wallet_transactions for select to authenticated using ((select public.is_store_admin()));
drop policy if exists "Customers can read own wallet ledger" on public.store_wallet_transactions;
create policy "Customers can read own wallet ledger" on public.store_wallet_transactions for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.review_store_deposit(p_deposit_id uuid, p_approve boolean, p_admin_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.store_deposits%rowtype;
begin
  if not public.is_store_admin() then
    raise exception 'not authorized';
  end if;
  select * into d from public.store_deposits where id = p_deposit_id for update;
  if not found then raise exception 'deposit not found'; end if;
  if d.status <> 'pending' then raise exception 'deposit already reviewed'; end if;
  update public.store_deposits
  set status = case when p_approve then 'approved' else 'rejected' end,
      admin_note = p_admin_note,
      reviewed_at = now()
  where id = p_deposit_id;
  if p_approve then
    insert into public.store_wallet_transactions(user_id,amount,transaction_type,reference_id,description)
    values(d.user_id,d.amount,'deposit',d.id,'اعتماد إيداع رقم ' || d.transfer_reference)
    on conflict (transaction_type,reference_id) do nothing;
  end if;
end;
$$;
revoke all on function public.review_store_deposit(uuid,boolean,text) from public;
grant execute on function public.review_store_deposit(uuid,boolean,text) to authenticated;
