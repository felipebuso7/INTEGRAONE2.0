-- Catálogo de serviços/LPU, isolado por organização e sem alteração destrutiva.

create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text not null,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  unique (organization_id, code)
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid references public.service_categories(id),
  code text not null,
  name text not null,
  description text,
  billing_unit text not null,
  periodicity text not null default 'one_time' check (periodicity in ('one_time','monthly','quarterly','semiannual','annual')),
  default_term_days integer not null default 1 check (default_term_days > 0),
  reference_price numeric(14,2) not null check (reference_price >= 0),
  minimum_price numeric(14,2) not null check (minimum_price >= 0),
  status text not null default 'active' check (status in ('active','inactive','archived')),
  valid_from date not null default current_date,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  unique (organization_id, code),
  check (valid_until is null or valid_until >= valid_from)
);

create table if not exists public.service_price_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  reference_price numeric(14,2) not null check (reference_price >= 0),
  minimum_price numeric(14,2) not null check (minimum_price >= 0),
  version integer not null default 1 check (version > 0),
  effective_from date not null,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now()
);

create index if not exists service_categories_org_idx on public.service_categories(organization_id, status);
create index if not exists services_org_idx on public.services(organization_id, status);
create index if not exists services_category_idx on public.services(category_id);
create index if not exists service_price_history_service_idx on public.service_price_history(service_id, effective_from desc);

alter table public.services add column if not exists periodicity text not null default 'one_time';
alter table public.services add column if not exists default_term_days integer not null default 1;
alter table public.service_price_history add column if not exists periodicity text not null default 'one_time';
alter table public.service_price_history add column if not exists version integer not null default 1;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='service_categories_id_organization_unique') then
    alter table public.service_categories add constraint service_categories_id_organization_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='services_id_organization_unique') then
    alter table public.services add constraint services_id_organization_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='service_category_same_org') then
    alter table public.services add constraint service_category_same_org foreign key (category_id, organization_id) references public.service_categories(id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='service_price_history_same_org') then
    alter table public.service_price_history add constraint service_price_history_same_org foreign key (service_id, organization_id) references public.services(id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='service_price_history_service_version_unique') then
    alter table public.service_price_history add constraint service_price_history_service_version_unique unique (service_id, version);
  end if;
end $$;

alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.service_price_history enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_categories' and policyname='service_categories_member_read') then
    create policy service_categories_member_read on public.service_categories for select using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_categories' and policyname='service_categories_admin_insert') then
    create policy service_categories_admin_insert on public.service_categories for insert with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_categories' and policyname='service_categories_admin_update') then
    create policy service_categories_admin_update on public.service_categories for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='services' and policyname='services_member_read') then
    create policy services_member_read on public.services for select using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='services' and policyname='services_admin_insert') then
    create policy services_admin_insert on public.services for insert with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='services' and policyname='services_admin_update') then
    create policy services_admin_update on public.services for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_price_history' and policyname='service_price_history_member_read') then
    create policy service_price_history_member_read on public.service_price_history for select using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_price_history' and policyname='service_price_history_admin_write') then
    create policy service_price_history_admin_write on public.service_price_history for insert with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
end $$;

alter policy service_categories_member_read on public.service_categories using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
alter policy service_categories_admin_update on public.service_categories using (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id()) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
alter policy services_member_read on public.services using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
alter policy services_admin_update on public.services using (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id()) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
alter policy service_price_history_member_read on public.service_price_history using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
