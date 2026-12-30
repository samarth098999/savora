-- SAVORA monetization foundation. Apply in Supabase SQL Editor before deploying functions.
create extension if not exists pgcrypto;

create table if not exists public.subscription_plans (
  id text primary key,
  name text not null,
  amount_paise integer not null check (amount_paise > 0),
  duration_days integer not null check (duration_days > 0),
  currency text not null default 'INR',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.subscription_plans(id,name,amount_paise,duration_days)
values ('monthly','Monthly',9900,30),('quarterly','Quarterly',24900,90),('yearly','Yearly',79900,365)
on conflict (id) do update set name=excluded.name, amount_paise=excluded.amount_paise, duration_days=excluded.duration_days;

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  gateway_order_id text not null unique,
  amount_paise integer not null,
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  gateway_payment_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  payment_order_id uuid not null unique references public.payment_orders(id),
  status text not null default 'active' check (status in ('active','expired','cancelled','refunded')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists subscriptions_user_status_idx on public.subscriptions(user_id,status,ends_at desc);
create index if not exists payment_orders_user_created_idx on public.payment_orders(user_id,created_at desc);

alter table public.subscription_plans enable row level security;
alter table public.payment_orders enable row level security;
alter table public.subscriptions enable row level security;

drop policy if exists "Anyone can read active subscription plans" on public.subscription_plans;
create policy "Anyone can read active subscription plans" on public.subscription_plans for select using (active);

drop policy if exists "Users can read their own payment orders" on public.payment_orders;
create policy "Users can read their own payment orders" on public.payment_orders for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can read their own subscriptions" on public.subscriptions;
create policy "Users can read their own subscriptions" on public.subscriptions for select to authenticated using (auth.uid() = user_id);

-- No client insert/update/delete policies: only trusted Edge Functions using service-role access may write payments.

-- Admins may read billing records; all writes remain server-only.
drop policy if exists "Admins can read all payment orders" on public.payment_orders;
create policy "Admins can read all payment orders" on public.payment_orders for select to authenticated
using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can read all subscriptions" on public.subscriptions;
create policy "Admins can read all subscriptions" on public.subscriptions for select to authenticated
using (exists (select 1 from public.admins a where a.user_id = auth.uid()));
