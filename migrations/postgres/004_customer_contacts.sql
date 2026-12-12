create table if not exists public.customer_contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null check (length(trim(name)) >= 2),
  job_title text,
  phone text,
  email text,
  is_primary boolean not null default false,
  status text not null default 'active' check (status in ('active','archived')),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_contact_same_org foreign key (customer_id, organization_id) references public.customers(id, organization_id)
);

create index if not exists customer_contacts_org_customer_idx on public.customer_contacts(organization_id, customer_id, status);
create index if not exists customer_contacts_org_email_idx on public.customer_contacts(organization_id, email);
create unique index if not exists customer_contacts_one_primary_idx on public.customer_contacts(customer_id) where is_primary and status='active';

alter table public.customer_contacts enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customer_contacts' and policyname='customer_contacts_read_scoped') then
    create policy customer_contacts_read_scoped on public.customer_contacts for select using (public.is_org_member(organization_id) and public.has_org_role(organization_id,array['admin','manager','viewer']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customer_contacts' and policyname='customer_contacts_insert_scoped') then
    create policy customer_contacts_insert_scoped on public.customer_contacts for insert with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']) and created_by=auth.uid() and updated_by=auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customer_contacts' and policyname='customer_contacts_update_scoped') then
    create policy customer_contacts_update_scoped on public.customer_contacts for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (organization_id=public.active_org_id() and updated_by=auth.uid());
  end if;
end $$;
