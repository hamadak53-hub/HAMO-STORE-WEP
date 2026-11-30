-- HAMO STORE editable service catalogue
create table if not exists public.store_services (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  package_name text not null,
  price numeric(12,2) not null default 0 check (price >= 0),
  currency text not null default 'EGP',
  description text,
  field_label text not null default 'بيانات الحساب',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.store_services enable row level security;
grant select on public.store_services to anon, authenticated;
grant insert, update, delete on public.store_services to authenticated;
drop policy if exists "Anyone can view active store services" on public.store_services;
create policy "Anyone can view active store services"
on public.store_services for select to anon, authenticated using (active = true or (select public.is_store_admin()));
drop policy if exists "Admins can insert store services" on public.store_services;
create policy "Admins can insert store services"
on public.store_services for insert to authenticated with check ((select public.is_store_admin()));
drop policy if exists "Admins can update store services" on public.store_services;
create policy "Admins can update store services"
on public.store_services for update to authenticated using ((select public.is_store_admin())) with check ((select public.is_store_admin()));
drop policy if exists "Admins can delete store services" on public.store_services;
create policy "Admins can delete store services"
on public.store_services for delete to authenticated using ((select public.is_store_admin()));

insert into public.store_services(category,name,package_name,price,description,field_label,sort_order) values
('tiktok','TikTok Coins','100 كوينز',60,'شحن TikTok Coins','اسم مستخدم TikTok',10),
('tiktok','TikTok Coins','500 كوينز',295,'شحن TikTok Coins','اسم مستخدم TikTok',20),
('tiktok','TikTok Coins','1,000 كوينز',590,'شحن TikTok Coins','اسم مستخدم TikTok',30),
('pubg','PUBG Mobile UC','60 UC',55,'شحن UC','Player ID',40),
('pubg','PUBG Mobile UC','325 UC',250,'شحن UC','Player ID',50),
('pubg','PUBG Mobile UC','660 UC',500,'شحن UC','Player ID',60),
('pubg','PUBG Mobile UC','1,800 UC',1225,'شحن UC','Player ID',70),
('pubg','PUBG Mobile UC','8,100 UC',4850,'شحن UC','Player ID',80)
on conflict do nothing;
