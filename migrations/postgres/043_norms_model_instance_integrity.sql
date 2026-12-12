-- Integridade do modelo de normas e das instâncias aplicadas.
-- Migration aditiva e não destrutiva. Mantém as tabelas legadas e torna
-- explícita a separação entre modelo por organização e cópia da implantação.

alter table public.standard_items
  add column if not exists response_type text not null default 'text_long',
  add column if not exists is_required boolean not null default false,
  add column if not exists instructions text,
  add column if not exists evidence_required boolean not null default false,
  add column if not exists expected_document text,
  add column if not exists max_files integer,
  add column if not exists accepted_extensions text[];

alter table public.standard_template_tasks
  add column if not exists is_required boolean not null default false,
  add column if not exists instructions text,
  add column if not exists evidence_required boolean not null default false;

alter table public.standard_expected_documents
  add column if not exists is_required boolean not null default true,
  add column if not exists instructions text,
  add column if not exists max_files integer,
  add column if not exists accepted_extensions text[];

alter table public.implementation_items
  add column if not exists response_type text not null default 'text_long',
  add column if not exists is_required boolean not null default false,
  add column if not exists instructions text,
  add column if not exists evidence_required boolean not null default false,
  add column if not exists expected_document text,
  add column if not exists max_files integer,
  add column if not exists accepted_extensions text[];

alter table public.implementation_tasks
  add column if not exists is_required boolean not null default false,
  add column if not exists instructions text,
  add column if not exists evidence_required boolean not null default false;

alter table public.implementation_documents
  add column if not exists is_required boolean not null default true,
  add column if not exists instructions text,
  add column if not exists max_files integer,
  add column if not exists accepted_extensions text[];

do $$ begin
  alter table public.standard_items add constraint standard_items_response_type_check
    check (response_type in ('text_short','text_long','date','number','select','checklist','upload','approval'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.standard_items add constraint standard_items_max_files_check
    check (max_files is null or (max_files > 0 and max_files <= 100));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.standard_expected_documents add constraint standard_expected_documents_max_files_check
    check (max_files is null or (max_files > 0 and max_files <= 100));
exception when duplicate_object then null; end $$;

-- O contrato e o item contratado são vínculos opcionais da implantação.
-- A aplicação continua válida para implantações legadas sem contrato.
alter table public.implementations
  add column if not exists contract_id uuid,
  add column if not exists contract_item_id uuid,
  add column if not exists source_standard_snapshot jsonb;

do $$ begin
  if to_regclass('public.contracts') is not null and not exists (select 1 from pg_constraint where conname = 'implementations_contract_org_fk') then
    alter table public.implementations add constraint implementations_contract_org_fk
      foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict;
  end if;
  if to_regclass('public.contract_items') is not null then
    if not exists (select 1 from pg_constraint where conname = 'contract_items_id_org_unique') then
      alter table public.contract_items add constraint contract_items_id_org_unique unique (id, organization_id);
    end if;
    if not exists (select 1 from pg_constraint where conname = 'implementations_contract_item_org_fk') then
      alter table public.implementations add constraint implementations_contract_item_org_fk
        foreign key (contract_item_id, organization_id) references public.contract_items(id, organization_id) on delete restrict;
    end if;
  end if;
end $$;

create unique index if not exists implementations_active_standard_contract_unique
  on public.implementations(organization_id, contract_id, contract_item_id, source_standard_id)
  where archived_at is null and contract_id is not null;
create unique index if not exists implementations_active_standard_contract_without_item_unique
  on public.implementations(organization_id, contract_id, source_standard_id)
  where archived_at is null and contract_id is not null and contract_item_id is null;

create table if not exists public.implementation_model_snapshots (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  source_standard_id uuid not null,
  source_standard_scope text not null check (source_standard_scope in ('global','tenant')),
  source_standard_version integer not null check (source_standard_version > 0),
  snapshot jsonb not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint implementation_model_snapshots_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_model_snapshots_one_per_impl unique (implementation_id)
);

create table if not exists public.implementation_item_responses (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  item_id uuid not null,
  response jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','submitted','approved','rejected','completed')),
  answered_by uuid references auth.users(id),
  answered_at timestamptz,
  review_comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint implementation_item_responses_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_item_responses_item_fk foreign key (item_id) references public.implementation_items(id) on delete cascade,
  constraint implementation_item_responses_unique unique (implementation_id, item_id)
);

create table if not exists public.implementation_evidence (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  item_id uuid not null,
  storage_path text not null,
  file_name text not null,
  file_size bigint not null check (file_size > 0),
  mime_type text,
  version integer not null default 1 check (version > 0),
  status text not null default 'submitted' check (status in ('submitted','approved','rejected','archived')),
  uploaded_by uuid not null references auth.users(id),
  uploaded_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_comment text,
  constraint implementation_evidence_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_evidence_item_fk foreign key (item_id) references public.implementation_items(id) on delete cascade
);

create table if not exists public.implementation_history (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint implementation_history_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade
);

create index if not exists implementation_evidence_item_idx on public.implementation_evidence(organization_id, implementation_id, item_id, version desc);
create index if not exists implementation_history_impl_idx on public.implementation_history(organization_id, implementation_id, changed_at desc);

alter table public.implementation_model_snapshots enable row level security;
alter table public.implementation_item_responses enable row level security;
alter table public.implementation_evidence enable row level security;
alter table public.implementation_history enable row level security;

do $$ declare t text; begin
  foreach t in array array['implementation_model_snapshots','implementation_item_responses','implementation_evidence','implementation_history'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

-- Toda nova norma tenant recebe as cinco fases padrão no mesmo commit.
create or replace function public.ensure_standard_default_phases()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.standard_phases (standard_id, standard_scope, organization_id, code, name, description, sort_order, created_by, updated_by)
  select new.id, new.scope, new.organization_id, item.code, item.name, item.description, item.sort_order, new.created_by, new.updated_by
  from (values
    ('KICKOFF','Kickoff','Início e alinhamento da implantação.',1),
    ('PLANEJAMENTO','Planejamento','Escopo, cronograma e responsáveis.',2),
    ('IMPLANTACAO','Implantação','Execução dos requisitos e evidências.',3),
    ('KIT_AUDITORIA','Kit Auditoria','Organização da documentação para auditoria.',4),
    ('AUDITORIA','Auditoria','Preparação, realização e registros da auditoria.',5)
  ) as item(code,name,description,sort_order)
  where not exists (select 1 from public.standard_phases p where p.standard_id = new.id and p.sort_order = item.sort_order);
  return new;
end;
$$;

drop trigger if exists standards_default_phases_after_insert on public.standards;
create trigger standards_default_phases_after_insert
after insert on public.standards
for each row execute function public.ensure_standard_default_phases();

-- Reconcilia normas existentes sem criar fases duplicadas.
insert into public.standard_phases (standard_id, standard_scope, organization_id, code, name, description, sort_order, created_by, updated_by)
select s.id, s.scope, s.organization_id, item.code, item.name, item.description, item.sort_order, s.created_by, s.updated_by
from public.standards s
cross join (values
  ('KICKOFF','Kickoff','Início e alinhamento da implantação.',1),
  ('PLANEJAMENTO','Planejamento','Escopo, cronograma e responsáveis.',2),
  ('IMPLANTACAO','Implantação','Execução dos requisitos e evidências.',3),
  ('KIT_AUDITORIA','Kit Auditoria','Organização da documentação para auditoria.',4),
  ('AUDITORIA','Auditoria','Preparação, realização e registros da auditoria.',5)
) as item(code,name,description,sort_order)
where not exists (select 1 from public.standard_phases p where p.standard_id=s.id and p.sort_order=item.sort_order);

-- Congela a estrutura do modelo no momento da aplicação, antes de qualquer
-- alteração posterior no cadastro administrativo.
create or replace function public.capture_implementation_model_snapshot()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_standard public.standards%rowtype; v_snapshot jsonb;
begin
  select * into v_standard from public.standards where id = new.source_standard_id and scope = new.source_standard_scope;
  if not found then return new; end if;
  select jsonb_build_object(
    'standard', to_jsonb(v_standard),
    'phases', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort_order) from public.standard_phases p where p.standard_id=v_standard.id and p.standard_scope=v_standard.scope and p.organization_id is not distinct from v_standard.organization_id and p.status <> 'archived'), '[]'::jsonb),
    'clauses', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort_order) from public.standard_clauses p where p.standard_id=v_standard.id and p.standard_scope=v_standard.scope and p.organization_id is not distinct from v_standard.organization_id and p.status <> 'archived'), '[]'::jsonb),
    'requirements', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort_order) from public.standard_requirements p where p.standard_id=v_standard.id and p.standard_scope=v_standard.scope and p.organization_id is not distinct from v_standard.organization_id and p.status <> 'archived'), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort_order) from public.standard_items p where p.standard_id=v_standard.id and p.standard_scope=v_standard.scope and p.organization_id is not distinct from v_standard.organization_id and p.status <> 'archived'), '[]'::jsonb),
    'tasks', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort_order) from public.standard_template_tasks p where p.standard_id=v_standard.id and p.standard_scope=v_standard.scope and p.organization_id is not distinct from v_standard.organization_id and p.status <> 'archived'), '[]'::jsonb),
    'documents', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort_order) from public.standard_expected_documents p where p.standard_id=v_standard.id and p.standard_scope=v_standard.scope and p.organization_id is not distinct from v_standard.organization_id and p.status <> 'archived'), '[]'::jsonb),
    'captured_at', now()
  ) into v_snapshot;
  insert into public.implementation_model_snapshots(implementation_id,organization_id,source_standard_id,source_standard_scope,source_standard_version,snapshot,created_by)
  values(new.id,new.organization_id,v_standard.id,v_standard.scope,v_standard.version,v_snapshot,new.created_by)
  on conflict (implementation_id) do nothing;
  update public.implementations set source_standard_snapshot = v_snapshot where id = new.id and organization_id = new.organization_id and source_standard_snapshot is null;
  return new;
end;
$$;

drop trigger if exists implementations_capture_model_snapshot on public.implementations;
create trigger implementations_capture_model_snapshot
after insert on public.implementations
for each row execute function public.capture_implementation_model_snapshot();

create or replace function public.copy_implementation_item_metadata()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$ begin
  update public.implementation_items i set response_type=s.response_type,is_required=s.is_required,instructions=s.instructions,evidence_required=s.evidence_required,expected_document=s.expected_document,max_files=s.max_files,accepted_extensions=s.accepted_extensions
  from public.standard_items s where i.id=new.id and s.id=new.source_item_id;
  return new;
end; $$;
drop trigger if exists implementation_items_copy_model_metadata on public.implementation_items;
create trigger implementation_items_copy_model_metadata after insert on public.implementation_items for each row execute function public.copy_implementation_item_metadata();

