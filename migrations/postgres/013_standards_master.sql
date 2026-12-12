-- Cadastro mestre de normas e templates ISO.
-- Não destrutiva: cria somente objetos inexistentes.

create table if not exists public.standards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete restrict,
  scope text not null default 'tenant' check (scope in ('global', 'tenant')),
  code text not null,
  name text not null,
  description text,
  version integer not null default 1 check (version > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standards_scope_org_check check ((scope = 'global' and organization_id is null) or (scope = 'tenant' and organization_id is not null)),
  constraint standards_id_scope_org_unique unique (id, scope, organization_id)
);

create unique index if not exists standards_global_code_unique on public.standards (lower(code)) where scope = 'global';
create unique index if not exists standards_tenant_code_unique on public.standards (organization_id, lower(code)) where scope = 'tenant';
create index if not exists standards_org_status_idx on public.standards (organization_id, status);

create table if not exists public.standard_phases (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_scope text not null,
  organization_id uuid,
  code text,
  name text not null,
  description text,
  sort_order integer not null default 1 check (sort_order > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)),
  default_responsible_user_id uuid,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standard_phases_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_phases_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_phases_order_unique on public.standard_phases (standard_id, sort_order) where status <> 'archived';
create index if not exists standard_phases_parent_idx on public.standard_phases (standard_id, sort_order);

create table if not exists public.standard_clauses (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_scope text not null,
  organization_id uuid,
  phase_id uuid not null,
  code text,
  title text not null,
  description text,
  sort_order integer not null default 1 check (sort_order > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)),
  default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_clauses_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_clauses_phase_fk foreign key (phase_id) references public.standard_phases(id) on delete cascade,
  constraint standard_clauses_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_clauses_order_unique on public.standard_clauses (phase_id, sort_order) where status <> 'archived';
create index if not exists standard_clauses_parent_idx on public.standard_clauses (phase_id, sort_order);

create table if not exists public.standard_requirements (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  clause_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_requirements_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_requirements_clause_fk foreign key (clause_id) references public.standard_clauses(id) on delete cascade,
  constraint standard_requirements_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_requirements_order_unique on public.standard_requirements (clause_id, sort_order) where status <> 'archived';
create index if not exists standard_requirements_parent_idx on public.standard_requirements (clause_id, sort_order);

create table if not exists public.standard_items (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  requirement_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_items_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_items_requirement_fk foreign key (requirement_id) references public.standard_requirements(id) on delete cascade,
  constraint standard_items_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_items_order_unique on public.standard_items (requirement_id, sort_order) where status <> 'archived';
create index if not exists standard_items_parent_idx on public.standard_items (requirement_id, sort_order);

create table if not exists public.standard_template_tasks (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  item_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_template_tasks_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_template_tasks_item_fk foreign key (item_id) references public.standard_items(id) on delete cascade,
  constraint standard_template_tasks_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_template_tasks_order_unique on public.standard_template_tasks (item_id, sort_order) where status <> 'archived';
create index if not exists standard_template_tasks_parent_idx on public.standard_template_tasks (item_id, sort_order);

create table if not exists public.standard_expected_documents (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  item_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_expected_documents_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_expected_documents_item_fk foreign key (item_id) references public.standard_items(id) on delete cascade,
  constraint standard_expected_documents_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_expected_documents_order_unique on public.standard_expected_documents (item_id, sort_order) where status <> 'archived';
create index if not exists standard_expected_documents_parent_idx on public.standard_expected_documents (item_id, sort_order);

create table if not exists public.standard_change_history (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null references public.standards(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete restrict, entity_type text not null, entity_id uuid not null,
  action text not null check (action in ('created', 'updated', 'archived', 'reordered')),
  version integer not null, changed_by uuid references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null
);
create index if not exists standard_change_history_standard_idx on public.standard_change_history (standard_id, changed_at desc);

create unique index if not exists standard_clauses_code_unique on public.standard_clauses (phase_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_requirements_code_unique on public.standard_requirements (clause_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_items_code_unique on public.standard_items (requirement_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_template_tasks_code_unique on public.standard_template_tasks (item_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_expected_documents_code_unique on public.standard_expected_documents (item_id, lower(code)) where code is not null and status <> 'archived';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'standard_clauses_phase_scope_fk') then
    alter table public.standard_clauses add constraint standard_clauses_phase_scope_fk foreign key (phase_id, standard_scope, organization_id) references public.standard_phases(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_requirements_clause_scope_fk') then
    alter table public.standard_requirements add constraint standard_requirements_clause_scope_fk foreign key (clause_id, standard_scope, organization_id) references public.standard_clauses(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_items_requirement_scope_fk') then
    alter table public.standard_items add constraint standard_items_requirement_scope_fk foreign key (requirement_id, standard_scope, organization_id) references public.standard_requirements(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_item_scope_fk') then
    alter table public.standard_template_tasks add constraint standard_template_tasks_item_scope_fk foreign key (item_id, standard_scope, organization_id) references public.standard_items(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_expected_documents_item_scope_fk') then
    alter table public.standard_expected_documents add constraint standard_expected_documents_item_scope_fk foreign key (item_id, standard_scope, organization_id) references public.standard_items(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
end $$;

create or replace function public.record_standard_change(
  p_standard_id uuid,
  p_organization_id uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_action text,
  p_version integer,
  p_snapshot jsonb
) returns public.standard_change_history
language plpgsql security definer set search_path = public, pg_temp
as $$
declare result public.standard_change_history;
begin
  if auth.uid() is null or p_organization_id is null or p_organization_id <> public.active_org_id() or not public.has_org_role(p_organization_id, array['admin']) then
    raise exception using errcode = '42501', message = 'Sem permissão para registrar alteração de norma';
  end if;
  if not exists (select 1 from public.standards s where s.id = p_standard_id and s.organization_id = p_organization_id and s.scope = 'tenant') then
    raise exception using errcode = '42504', message = 'Norma não encontrada';
  end if;
  insert into public.standard_change_history (standard_id, organization_id, entity_type, entity_id, action, version, changed_by, snapshot)
  values (p_standard_id, p_organization_id, p_entity_type, p_entity_id, p_action, p_version, auth.uid(), coalesce(p_snapshot, '{}'::jsonb))
  returning * into result;
  return result;
end;
$$;
revoke all on function public.record_standard_change(uuid, uuid, text, uuid, text, integer, jsonb) from public;
grant execute on function public.record_standard_change(uuid, uuid, text, uuid, text, integer, jsonb) to authenticated;

alter table public.standard_phases enable row level security;
alter table public.standard_clauses enable row level security;
alter table public.standard_requirements enable row level security;
alter table public.standard_items enable row level security;
alter table public.standard_template_tasks enable row level security;
alter table public.standard_expected_documents enable row level security;
alter table public.standard_change_history enable row level security;

drop policy if exists standards_read on public.standards;
create policy standards_read on public.standards for select to authenticated using (scope = 'global' or organization_id = public.active_org_id());
drop policy if exists standards_write on public.standards;
create policy standards_write on public.standards for insert to authenticated with check (scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin']));
drop policy if exists standards_update on public.standards;
create policy standards_update on public.standards for update to authenticated using (scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin'])) with check (scope = 'tenant' and organization_id = public.active_org_id());

do $$ declare t text; begin
  foreach t in array array['standard_phases','standard_clauses','standard_requirements','standard_items','standard_template_tasks','standard_expected_documents'] loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select to authenticated using (standard_scope = ''global'' or organization_id = public.active_org_id())', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all to authenticated using (standard_scope = ''tenant'' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin''])) with check (standard_scope = ''tenant'' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'']))', t, t);
  end loop;
end $$;

drop policy if exists standard_change_history_read on public.standard_change_history;
create policy standard_change_history_read on public.standard_change_history for select to authenticated using (organization_id = public.active_org_id());

