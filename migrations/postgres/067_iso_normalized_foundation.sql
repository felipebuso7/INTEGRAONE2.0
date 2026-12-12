-- Fundação normalizada do núcleo ISO.
-- Aditiva e compatível com o modelo legado 013/016/043.
-- Não remove tabelas, colunas ou dados existentes.

create table if not exists public.standard_versions (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_scope text not null default 'tenant' check (standard_scope = 'tenant'),
  organization_id uuid,
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft','active','superseded','archived')),
  valid_from date,
  snapshot jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standard_versions_parent_fk foreign key (standard_id, standard_scope, organization_id)
    references public.standards(id, scope, organization_id) on delete cascade,
  constraint standard_versions_id_scope_org_unique unique (id, standard_scope, organization_id),
  constraint standard_versions_org_check check ((standard_scope = 'global' and organization_id is null) or (standard_scope = 'tenant' and organization_id is not null))
);
create unique index if not exists standard_versions_number_unique
  on public.standard_versions(standard_id, standard_scope, organization_id, version);
create index if not exists standard_versions_status_idx
  on public.standard_versions(organization_id, standard_id, status);

create table if not exists public.standard_item_dependencies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid,
  standard_scope text not null check (standard_scope in ('global','tenant')),
  item_id uuid not null,
  depends_on_item_id uuid not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint standard_item_dependencies_item_fk foreign key (item_id, standard_scope, organization_id)
    references public.standard_items(id, standard_scope, organization_id) on delete cascade,
  constraint standard_item_dependencies_parent_fk foreign key (depends_on_item_id, standard_scope, organization_id)
    references public.standard_items(id, standard_scope, organization_id) on delete restrict,
  constraint standard_item_dependencies_not_self check (item_id <> depends_on_item_id),
  constraint standard_item_dependencies_unique unique (item_id, depends_on_item_id, standard_scope, organization_id)
);
create index if not exists standard_item_dependencies_parent_idx
  on public.standard_item_dependencies(organization_id, item_id);

create table if not exists public.standard_roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (organization_id, code),
  unique (id, organization_id)
);
create index if not exists standard_roles_org_status_idx on public.standard_roles(organization_id, status);

create table if not exists public.standard_item_role_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  standard_scope text not null default 'tenant' check (standard_scope = 'tenant'),
  item_id uuid not null,
  role_id uuid not null,
  rule_type text not null check (rule_type in ('responsible','approver','observer')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint standard_item_role_rules_item_fk foreign key (item_id, standard_scope, organization_id)
    references public.standard_items(id, standard_scope, organization_id) on delete cascade,
  constraint standard_item_role_rules_role_fk foreign key (role_id, organization_id)
    references public.standard_roles(id, organization_id) on delete cascade,
  constraint standard_item_role_rules_unique unique (item_id, role_id, rule_type)
);
create index if not exists standard_item_role_rules_item_idx on public.standard_item_role_rules(organization_id, item_id, rule_type);

create table if not exists public.service_standard_links (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  service_id uuid not null,
  standard_id uuid not null,
  standard_scope text not null check (standard_scope in ('global','tenant')),
  standard_version_id uuid,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint service_standard_links_service_fk foreign key (service_id, organization_id)
    references public.services(id, organization_id) on delete cascade,
  constraint service_standard_links_standard_fk foreign key (standard_id, standard_scope, organization_id)
    references public.standards(id, scope, organization_id) on delete restrict,
  constraint service_standard_links_version_fk foreign key (standard_version_id, standard_scope, organization_id)
    references public.standard_versions(id, standard_scope, organization_id) on delete restrict
);
create unique index if not exists service_standard_links_active_unique
  on public.service_standard_links(organization_id, service_id, standard_id)
  where status = 'active';
create index if not exists service_standard_links_service_idx on public.service_standard_links(organization_id, service_id, status);

alter table public.implementations add column if not exists source_standard_version_id uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementations_standard_version_fk') then
    alter table public.implementations add constraint implementations_standard_version_fk
      foreign key (source_standard_version_id, source_standard_scope, organization_id)
      references public.standard_versions(id, standard_scope, organization_id) on delete restrict;
  end if;
end $$;

create table if not exists public.implementation_assignments (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  role_id uuid,
  user_id uuid not null,
  scope text,
  starts_at date,
  ends_at date,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint implementation_assignments_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_assignments_member_fk foreign key (organization_id, user_id)
    references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_assignments_role_fk foreign key (role_id, organization_id)
    references public.standard_roles(id, organization_id) on delete restrict,
  constraint implementation_assignments_dates_check check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create unique index if not exists implementation_assignments_active_unique
  on public.implementation_assignments(implementation_id, organization_id, role_id, user_id)
  where status = 'active';
create index if not exists implementation_assignments_scope_idx on public.implementation_assignments(organization_id, implementation_id, status);

create table if not exists public.implementation_events (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  phase_id uuid,
  event_type text not null,
  title text not null,
  description text,
  responsible_user_id uuid,
  starts_at timestamptz not null,
  ends_at timestamptz,
  recurrence jsonb,
  status text not null default 'planned' check (status in ('planned','completed','cancelled')),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint implementation_events_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_events_phase_fk foreign key (phase_id, organization_id)
    references public.implementation_phases(id, organization_id) on delete restrict,
  constraint implementation_events_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_events_dates_check check (ends_at is null or ends_at >= starts_at)
);
create index if not exists implementation_events_calendar_idx on public.implementation_events(organization_id, starts_at, status);
create index if not exists implementation_events_impl_idx on public.implementation_events(organization_id, implementation_id, starts_at);

do $$ declare t text; begin
  foreach t in array array['standard_versions','standard_item_dependencies','standard_roles','standard_item_role_rules','service_standard_links','implementation_assignments','implementation_events'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

do $$ begin
  create policy standard_versions_read on public.standard_versions for select to authenticated
    using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  create policy standard_versions_write on public.standard_versions for all to authenticated
    using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
    with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  create policy standard_item_dependencies_read on public.standard_item_dependencies for select to authenticated
    using (standard_scope = 'global' or organization_id = public.active_org_id());
  create policy standard_item_dependencies_write on public.standard_item_dependencies for all to authenticated
    using (standard_scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
    with check (standard_scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  create policy standard_roles_read on public.standard_roles for select to authenticated
    using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  create policy standard_roles_write on public.standard_roles for all to authenticated
    using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
    with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  create policy standard_item_role_rules_read on public.standard_item_role_rules for select to authenticated
    using (organization_id = public.active_org_id());
  create policy standard_item_role_rules_write on public.standard_item_role_rules for all to authenticated
    using (standard_scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
    with check (standard_scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  create policy service_standard_links_read on public.service_standard_links for select to authenticated
    using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  create policy service_standard_links_write on public.service_standard_links for all to authenticated
    using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
    with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  create policy implementation_assignments_read on public.implementation_assignments for select to authenticated
    using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  create policy implementation_assignments_write on public.implementation_assignments for all to authenticated
    using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']))
    with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
  create policy implementation_events_read on public.implementation_events for select to authenticated
    using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  create policy implementation_events_write on public.implementation_events for all to authenticated
    using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']))
    with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
exception when duplicate_object then null;
end $$;

