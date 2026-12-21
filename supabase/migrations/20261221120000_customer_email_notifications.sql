-- Customer email notification outbox. Email delivery is dispatched by the Supabase Database Webhook.
create table if not exists public.store_email_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  subject text not null,
  body text not null,
  event_key text not null unique,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  attempts integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists store_email_outbox_pending_idx
  on public.store_email_outbox(created_at) where status = 'pending';
alter table public.store_email_outbox enable row level security;
revoke all on public.store_email_outbox from anon, authenticated;

create or replace function public.enqueue_store_customer_email(
  p_user_id uuid, p_event_type text, p_subject text, p_body text, p_event_key text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_user_id is null then return; end if;
  insert into public.store_email_outbox(user_id,event_type,subject,body,event_key)
  values(p_user_id,p_event_type,left(p_subject,180),left(p_body,5000),p_event_key)
  on conflict(event_key) do nothing;
end;
$$;
revoke all on function public.enqueue_store_customer_email(uuid,text,text,text,text) from public, anon, authenticated;

create or replace function public.email_customer_order_events()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_subject text; v_body text;
begin
  if tg_op = 'INSERT' then
    v_subject := 'تم استلام طلبك في HAMO STORE';
    v_body := 'استلمنا طلبك بنجاح.\nرقم الطلب: '||coalesce(new.order_number::text,new.id::text)||'\nالخدمة: '||new.service||'\nالباقة: '||new.package_name||'\nالحالة: '||new.status;
    perform public.enqueue_store_customer_email(new.user_id,'order_created',v_subject,v_body,'order-created:'||new.id::text);
  elsif old.status is distinct from new.status then
    v_subject := 'تحديث حالة طلبك في HAMO STORE';
    v_body := 'تم تحديث حالة طلبك.\nرقم الطلب: '||coalesce(new.order_number::text,new.id::text)||'\nالخدمة: '||new.service||'\nالحالة الجديدة: '||new.status;
    perform public.enqueue_store_customer_email(new.user_id,'order_status',v_subject,v_body,'order-status:'||new.id::text||':'||new.status);
  end if;
  return new;
end;
$$;
drop trigger if exists store_order_email_events on public.store_orders;
create trigger store_order_email_events after insert or update of status on public.store_orders
for each row execute function public.email_customer_order_events();

create or replace function public.email_customer_wallet_events()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_subject text; v_body text; v_kind text;
begin
  v_kind := case when new.amount < 0 then 'wallet_debit' else 'wallet_credit' end;
  v_subject := case when new.amount < 0 then 'تم خصم مبلغ من محفظتك' else 'تم إضافة مبلغ إلى محفظتك' end;
  v_body := case when new.amount < 0 then 'تم خصم ' else 'تم إضافة ' end
    ||to_char(abs(new.amount),'FM999999990.00')||' جنيه من/إلى محفظتك في HAMO STORE.\n'
    ||'نوع العملية: '||new.transaction_type||'\nالتفاصيل: '||coalesce(new.description,'—')
    ||'\nمعرّف العملية: '||new.id::text;
  perform public.enqueue_store_customer_email(new.user_id,v_kind,v_subject,v_body,'wallet-transaction:'||new.id::text);
  return new;
end;
$$;
drop trigger if exists store_wallet_email_events on public.store_wallet_transactions;
create trigger store_wallet_email_events after insert on public.store_wallet_transactions
for each row execute function public.email_customer_wallet_events();

create or replace function public.email_customer_deposit_events()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status is distinct from new.status then
    perform public.enqueue_store_customer_email(
      new.user_id,'deposit_'||new.status,
      case when new.status='approved' then 'تم قبول طلب شحن رصيدك' else 'تحديث طلب شحن رصيدك' end,
      'حالة طلب شحن الرصيد: '||new.status||E'\nالمبلغ: '||to_char(new.amount,'FM999999990.00')||' جنيه'
        ||E'\nملاحظات الإدارة: '||coalesce(new.admin_note,'لا توجد'),
      'deposit-status:'||new.id::text||':'||new.status
    );
  end if;
  return new;
end;
$$;
drop trigger if exists store_deposit_email_events on public.store_deposits;
create trigger store_deposit_email_events after update of status on public.store_deposits
for each row execute function public.email_customer_deposit_events();

create or replace function public.email_customer_support_replies()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_subject text;
begin
  select t.user_id,t.subject into v_owner,v_subject
  from public.store_support_tickets t where t.id=new.ticket_id;
  if exists(select 1 from public.store_admins a where a.user_id=new.sender_id) then
    perform public.enqueue_store_customer_email(
      v_owner,'support_reply','لديك رد جديد من دعم HAMO STORE',
      'تم الرد على تذكرتك: '||coalesce(v_subject,'')||E'\nالرسالة: '||new.body,
      'support-reply:'||new.id::text
    );
  end if;
  return new;
end;
$$;
drop trigger if exists store_support_email_events on public.store_support_messages;
create trigger store_support_email_events after insert on public.store_support_messages
for each row execute function public.email_customer_support_replies();
