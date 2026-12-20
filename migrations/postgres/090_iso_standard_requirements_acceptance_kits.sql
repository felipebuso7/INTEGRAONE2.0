-- Estrutura extensível do banco de normas ISO.
-- Aditiva e idempotente: não edita migrations históricas, não remove dados e não faz DROP.

alter table public.standard_requirements
  add column if not exists interpretation_internal text,
  add column if not exists acceptance_criteria text,
  add column if not exists default_weight numeric(10,2) not null default 1 check (default_weight >= 0),
  add column if not exists allows_external_link boolean not null default false,
  add column if not exists checklist_schema jsonb not null default '[]'::jsonb;

alter table public.standard_items
  add column if not exists interpretation_internal text,
  add column if not exists acceptance_criteria text,
  add column if not exists default_weight numeric(10,2) not null default 1 check (default_weight >= 0),
  add column if not exists allows_external_link boolean not null default false,
  add column if not exists checklist_schema jsonb not null default '[]'::jsonb,
  add column if not exists response_kind text not null default 'text_long',
  add column if not exists approval_required boolean not null default false;

update public.standard_items
set response_kind = case response_type
  when 'text_short' then 'text'
  when 'text_long' then 'text'
  when 'upload' then 'upload'
  when 'checklist' then 'checklist'
  when 'date' then 'date'
  when 'select' then 'selection'
  when 'number' then 'number'
  when 'approval' then 'confirmation'
  else 'text'
end
where response_kind = 'text_long';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'standard_items_response_kind_check') then
    alter table public.standard_items add constraint standard_items_response_kind_check
      check (response_kind in ('text','upload','external_link','checklist','date','selection','number','confirmation','task','event'));
  end if;
end $$;

create table if not exists public.standard_acceptance_criteria (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_scope text not null default 'tenant' check (standard_scope = 'tenant'),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  requirement_id uuid not null,
  item_id uuid,
  code text,
  statement text not null,
  sort_order integer not null default 1 check (sort_order > 0),
  is_required boolean not null default true,
  weight numeric(10,2) not null default 1 check (weight >= 0),
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standard_acceptance_criteria_standard_fk foreign key (standard_id, standard_scope, organization_id)
    references public.standards(id, scope, organization_id) on delete cascade,
  constraint standard_acceptance_criteria_requirement_fk foreign key (requirement_id, standard_scope, organization_id)
    references public.standard_requirements(id, standard_scope, organization_id) on delete cascade,
  constraint standard_acceptance_criteria_item_fk foreign key (item_id, standard_scope, organization_id)
    references public.standard_items(id, standard_scope, organization_id) on delete cascade,
  constraint standard_acceptance_criteria_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create index if not exists standard_acceptance_criteria_requirement_idx
  on public.standard_acceptance_criteria(organization_id, requirement_id, sort_order)
  where status <> 'archived';
create unique index if not exists standard_acceptance_criteria_code_unique
  on public.standard_acceptance_criteria(organization_id, requirement_id, lower(code))
  where code is not null and status <> 'archived';

create table if not exists public.standard_progress_rules (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_version_id uuid,
  standard_scope text not null default 'tenant' check (standard_scope = 'tenant'),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  rule_type text not null check (rule_type in ('item','phase','implementation','audit_kit')),
  configuration jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint standard_progress_rules_standard_fk foreign key (standard_id, standard_scope, organization_id)
    references public.standards(id, scope, organization_id) on delete cascade,
  constraint standard_progress_rules_version_fk foreign key (standard_version_id, standard_scope, organization_id)
    references public.standard_versions(id, standard_scope, organization_id) on delete restrict
);
create index if not exists standard_progress_rules_lookup_idx
  on public.standard_progress_rules(organization_id, standard_id, standard_version_id, rule_type)
  where is_active;

create table if not exists public.standard_kits (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_version_id uuid,
  standard_scope text not null default 'tenant' check (standard_scope = 'tenant'),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  kit_type text not null check (kit_type in ('pre_audit','audit')),
  code text not null,
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft','active','archived')),
  sort_order integer not null default 1 check (sort_order > 0),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standard_kits_standard_fk foreign key (standard_id, standard_scope, organization_id)
    references public.standards(id, scope, organization_id) on delete cascade,
  constraint standard_kits_version_fk foreign key (standard_version_id, standard_scope, organization_id)
    references public.standard_versions(id, standard_scope, organization_id) on delete restrict,
  constraint standard_kits_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_kits_code_unique
  on public.standard_kits(organization_id, standard_id, lower(code))
  where status <> 'archived';

create table if not exists public.standard_kit_items (
  id uuid primary key default gen_random_uuid(),
  kit_id uuid not null,
  standard_id uuid not null,
  standard_scope text not null default 'tenant' check (standard_scope = 'tenant'),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  requirement_id uuid,
  item_id uuid,
  document_title text,
  criterion text,
  sort_order integer not null default 1 check (sort_order > 0),
  is_required boolean not null default true,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint standard_kit_items_kit_fk foreign key (kit_id, standard_scope, organization_id)
    references public.standard_kits(id, standard_scope, organization_id) on delete cascade,
  constraint standard_kit_items_standard_fk foreign key (standard_id, standard_scope, organization_id)
    references public.standards(id, scope, organization_id) on delete cascade,
  constraint standard_kit_items_requirement_fk foreign key (requirement_id, standard_scope, organization_id)
    references public.standard_requirements(id, standard_scope, organization_id) on delete restrict,
  constraint standard_kit_items_item_fk foreign key (item_id, standard_scope, organization_id)
    references public.standard_items(id, standard_scope, organization_id) on delete restrict,
  constraint standard_kit_items_id_scope_org_unique unique (id, standard_scope, organization_id),
  constraint standard_kit_items_source_check check (requirement_id is not null or item_id is not null or document_title is not null)
);
create index if not exists standard_kit_items_lookup_idx
  on public.standard_kit_items(organization_id, kit_id, sort_order)
  where status <> 'archived';

do $$ declare t text; begin
  foreach t in array array['standard_acceptance_criteria','standard_progress_rules','standard_kits','standard_kit_items'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='standard_acceptance_criteria' and policyname='standard_acceptance_criteria_read') then
    create policy standard_acceptance_criteria_read on public.standard_acceptance_criteria for select to authenticated
      using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
    create policy standard_acceptance_criteria_write on public.standard_acceptance_criteria for all to authenticated
      using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
      with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  end if;
  if not exists (select 1 from pg_policies WHERE schemaname='public' and tablename='standard_progress_rules' and policyname='standard_progress_rules_read') then
    create policy standard_progress_rules_read on public.standard_progress_rules for select to authenticated
      using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
    create policy standard_progress_rules_write on public.standard_progress_rules for all to authenticated
      using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
      with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  end if;
  if not exists (select 1 from pg_policies WHERE schemaname='public' and tablename='standard_kits' and policyname='standard_kits_read') then
    create policy standard_kits_read on public.standard_kits for select to authenticated
      using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
    create policy standard_kits_write on public.standard_kits for all to authenticated
      using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
      with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  end if;
  if not exists (select 1 from pg_policies WHERE schemaname='public' and tablename='standard_kit_items' and policyname='standard_kit_items_read') then
    create policy standard_kit_items_read on public.standard_kit_items for select to authenticated
      using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
    create policy standard_kit_items_write on public.standard_kit_items for all to authenticated
      using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']))
      with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
  end if;
end $$;

comment on table public.standard_acceptance_criteria is 'Critérios de aceitação versionáveis por requisito/item do modelo ISO.';
comment on table public.standard_kits is 'Kits administrativos de pré-auditoria e auditoria, vinculáveis a uma versão da norma.';
comment on table public.standard_progress_rules is 'Regras configuráveis de cálculo e conclusão do modelo ISO.';
