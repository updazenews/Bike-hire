-- Updaze Mobility initial schema
-- Apply in the Supabase SQL editor before enabling live data.
create extension if not exists pgcrypto;

create type public.app_role as enum ('partner_admin', 'partner_finance', 'rider');
create type public.motorcycle_status as enum ('available', 'rented', 'maintenance', 'reserved', 'retired');
create type public.rider_status as enum ('application_pending', 'approved', 'active', 'suspended', 'terminated');
create type public.transaction_kind as enum ('income', 'expense', 'funding_repayment');
create type public.transaction_status as enum ('pending', 'confirmed', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.app_role not null default 'rider',
  created_at timestamptz not null default now()
);

create table public.motorcycles (
  id uuid primary key default gen_random_uuid(),
  fleet_code text not null unique,
  make text,
  model text,
  registration_number text unique,
  vin text,
  engine_cc integer,
  purchase_price numeric(12,2) not null default 0 check (purchase_price >= 0),
  purchase_date date,
  purchase_source text,
  current_mileage integer not null default 0 check (current_mileage >= 0),
  insurance_provider text,
  insurance_policy_number text,
  insurance_expiry date,
  status public.motorcycle_status not null default 'available',
  condition_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.riders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  id_number_encrypted text,
  phone text,
  email text,
  residential_address text,
  emergency_contact text,
  licence_category text,
  licence_expiry date,
  delivery_platform text,
  status public.rider_status not null default 'application_pending',
  created_at timestamptz not null default now()
);

create table public.rentals (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id),
  rider_id uuid not null references public.riders(id),
  start_date date not null,
  end_date date,
  weekly_rate numeric(12,2) not null default 600 check (weekly_rate > 0),
  status text not null default 'active' check (status in ('active','completed','cancelled')),
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  kind public.transaction_kind not null,
  transaction_date date not null default current_date,
  description text not null,
  category text not null,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text check (payment_method in ('eft','cash','card','other')),
  status public.transaction_status not null default 'pending',
  rider_id uuid references public.riders(id),
  motorcycle_id uuid references public.motorcycles(id),
  created_by uuid references auth.users(id),
  confirmed_by uuid references auth.users(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.funding_agreements (
  id uuid primary key default gen_random_uuid(),
  funder_name text not null,
  purchase_price numeric(12,2) not null check (purchase_price >= 0),
  approved_acquisition_costs numeric(12,2) not null default 0 check (approved_acquisition_costs >= 0),
  commencement_date date not null,
  term_months integer not null default 12 check (term_months = 12),
  excluded_personal_costs numeric(12,2) not null default 0 check (excluded_personal_costs >= 0),
  created_at timestamptz not null default now()
);

create table public.funding_repayments (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.funding_agreements(id),
  transaction_id uuid unique references public.transactions(id),
  due_date date not null,
  amount numeric(12,2) not null check (amount > 0),
  paid_at date,
  status text not null default 'scheduled' check (status in ('scheduled','paid','late','skipped')),
  created_at timestamptz not null default now()
);

create table public.business_settings (
  id integer primary key default 1 check (id = 1),
  weekly_rental_rate numeric(12,2) not null default 600,
  partner_one_share numeric(5,2) not null default 50 check (partner_one_share between 0 and 100),
  partner_two_share numeric(5,2) not null default 50 check (partner_two_share between 0 and 100),
  monthly_reserve numeric(12,2) not null default 0,
  updated_at timestamptz not null default now(),
  check (partner_one_share + partner_two_share = 100)
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Role helpers. Partner roles can access business records; riders are restricted to their own linked rider row.
create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_partner()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.current_app_role() in ('partner_admin','partner_finance'), false) $$;

create or replace function public.can_manage_finance()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.current_app_role() = 'partner_admin', false) $$;

alter table public.profiles enable row level security;
alter table public.motorcycles enable row level security;
alter table public.riders enable row level security;
alter table public.rentals enable row level security;
alter table public.transactions enable row level security;
alter table public.funding_agreements enable row level security;
alter table public.funding_repayments enable row level security;
alter table public.business_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles self or partner read" on public.profiles for select using (id = auth.uid() or public.is_partner());
create policy "partners manage profiles" on public.profiles for all using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');

create policy "partners read motorcycles" on public.motorcycles for select using (public.is_partner());
create policy "admins manage motorcycles" on public.motorcycles for all using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');
create policy "partners manage riders" on public.riders for all using (public.is_partner()) with check (public.is_partner());
create policy "riders read own record" on public.riders for select using (user_id = auth.uid());

create policy "partners manage rentals" on public.rentals for all using (public.is_partner()) with check (public.is_partner());
create policy "riders read own rentals" on public.rentals for select using (
  exists (select 1 from public.riders r where r.id = rider_id and r.user_id = auth.uid())
);

create policy "partners read transactions" on public.transactions for select using (public.is_partner());
create policy "partners capture pending transactions" on public.transactions for insert with check (public.is_partner() and status = 'pending' and confirmed_by is null and confirmed_at is null);
create policy "admins update transactions" on public.transactions for update using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');
create policy "admins delete transactions" on public.transactions for delete using (public.current_app_role() = 'partner_admin');
create policy "riders read own transactions" on public.transactions for select using (
  exists (select 1 from public.riders r where r.id = rider_id and r.user_id = auth.uid())
);

create policy "partners read funding agreements" on public.funding_agreements for select using (public.is_partner());
create policy "admins manage funding agreements" on public.funding_agreements for all using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');
create policy "partners read funding repayments" on public.funding_repayments for select using (public.is_partner());
create policy "admins manage funding repayments" on public.funding_repayments for all using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');
create policy "partners read business settings" on public.business_settings for select using (public.is_partner());
create policy "admin manages business settings" on public.business_settings for all using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');
create policy "partners read audit logs" on public.audit_logs for select using (public.is_partner());
create policy "admin writes audit logs" on public.audit_logs for insert with check (public.current_app_role() = 'partner_admin');

-- Identity ciphertext is still sensitive; only the admin role may read the rider table.
drop policy "partners manage riders" on public.riders;
create policy "admins manage riders" on public.riders for all using (public.current_app_role() = 'partner_admin') with check (public.current_app_role() = 'partner_admin');
create policy "finance read riders" on public.riders for select using (public.current_app_role() = 'partner_finance');

create or replace function public.confirm_transaction(p_transaction_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if public.current_app_role() <> 'partner_admin' then
    raise exception 'Only a partner administrator can confirm receipt';
  end if;
  update public.transactions
  set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
  where id = p_transaction_id and status = 'pending';
  if not found then raise exception 'Pending transaction not found'; end if;
end;
$$;
revoke all on function public.confirm_transaction(uuid) from public;
grant execute on function public.confirm_transaction(uuid) to authenticated;

insert into public.business_settings (id) values (1) on conflict (id) do nothing;

-- IMPORTANT: never store raw SA identity numbers in plaintext. Use an application-side encryption strategy
-- or a dedicated protected identity-document workflow before collecting this information.
