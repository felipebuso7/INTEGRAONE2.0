create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  company_name text not null check (length(trim(company_name)) >= 2),
  contact_name text not null check (length(trim(contact_name)) >= 2),
  email text,
  phone text,
  service_interest text,
  estimated_value numeric(14,2) not null default 0 check (estimated_value >= 0),
  source text,
  stage text not null default 'new' check (stage in ('new','qualification','diagnosis','meeting','scope','proposal','negotiation','decision','accepted','lost','postponed')),
  status text not null default 'active' check (status in ('active','archived')),
  assigned_to uuid references auth.users(id),
  next_follow_up timestamptz,
  notes text,
  archived_at timestamptz,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leads_id_organization_unique unique (id, organization_id)
);

create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  lead_id uuid not null references public.leads(id) on delete cascade,
  type text not null check (type in ('call','meeting','video','email','message','visit','diagnosis','proposal','negotiation','follow_up','note')),
  title text not null check (length(trim(title)) >= 2),
  description text,
  responsible_user_id uuid not null references auth.users(id),
  scheduled_at timestamptz not null,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'planned' check (status in ('planned','completed','rescheduled','cancelled')),
  result text,
  next_action text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lead_activity_same_org foreign key (lead_id, organization_id) references public.leads(id, organization_id)
);

create index if not exists leads_org_status_idx on public.leads(organization_id, status, stage);
create index if not exists leads_org_assigned_idx on public.leads(organization_id, assigned_to, status);
create index if not exists leads_org_follow_up_idx on public.leads(organization_id, next_follow_up);
create index if not exists lead_activities_org_lead_idx on public.lead_activities(organization_id, lead_id, scheduled_at);
create index if not exists lead_activities_org_responsible_idx on public.lead_activities(organization_id, responsible_user_id, status);

create table if not exists public.lead_transfers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  lead_id uuid not null,
  source_user_id uuid references auth.users(id),
  target_user_id uuid not null references auth.users(id),
  moved_by uuid not null references auth.users(id),
  reason text not null check (length(trim(reason)) >= 2),
  created_at timestamptz not null default now(),
  constraint transfer_lead_same_org foreign key (lead_id, organization_id) references public.leads(id, organization_id)
);
create index if not exists lead_transfers_org_lead_idx on public.lead_transfers(organization_id, lead_id, created_at);

alter table public.leads enable row level security;
alter table public.lead_activities enable row level security;
alter table public.lead_transfers enable row level security;

create policy leads_read_scoped on public.leads for select using (
  public.is_org_member(organization_id) and (public.has_org_role(organization_id,array['admin','manager','viewer']) or assigned_to=auth.uid())
);
create policy leads_insert_scoped on public.leads for insert with check (
  organization_id=public.active_org_id() and created_by=auth.uid() and updated_by=auth.uid() and public.is_org_member(organization_id) and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
);
create policy leads_update_scoped on public.leads for update using (
  public.is_org_member(organization_id) and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
) with check (
  organization_id=public.active_org_id() and updated_by=auth.uid() and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
);
create policy leads_delete_scoped on public.leads for delete using (public.has_org_role(organization_id,array['admin','manager']));

create policy activities_read_scoped on public.lead_activities for select using (public.is_org_member(organization_id) and (public.has_org_role(organization_id,array['admin','manager','viewer']) or responsible_user_id=auth.uid()));
create policy activities_insert_scoped on public.lead_activities for insert with check (organization_id=public.active_org_id() and public.is_org_member(organization_id) and created_by=auth.uid() and public.is_org_member(organization_id));
create policy activities_update_scoped on public.lead_activities for update using (public.is_org_member(organization_id) and (public.has_org_role(organization_id,array['admin','manager']) or responsible_user_id=auth.uid())) with check (organization_id=public.active_org_id() and updated_by=auth.uid());
create policy activities_delete_scoped on public.lead_activities for delete using (public.has_org_role(organization_id,array['admin','manager']));

create policy transfers_read_scoped on public.lead_transfers for select using (public.has_org_role(organization_id,array['admin','manager']) and public.is_org_member(organization_id));
create policy transfers_insert_scoped on public.lead_transfers for insert with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']) and moved_by=auth.uid() and public.is_org_member(organization_id));
