-- Rastreabilidade operacional da implantação ISO.
-- Aditiva e não destrutiva: preserva tarefas e registros existentes.

alter table public.standard_template_tasks
  add column if not exists priority text not null default 'normal',
  add column if not exists expected_document text,
  add column if not exists depends_on_task_id uuid,
  add column if not exists comment text;

do $$ begin
  alter table public.standard_template_tasks add constraint standard_template_tasks_priority_check
    check (priority in ('low','normal','high','urgent'));
exception when duplicate_object then null; end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_id_scope_org_unique') then
    alter table public.standard_template_tasks add constraint standard_template_tasks_id_scope_org_unique
      unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_dependency_org_fk') then
    alter table public.standard_template_tasks add constraint standard_template_tasks_dependency_org_fk
      foreign key (depends_on_task_id, organization_id)
      references public.standard_template_tasks(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_not_self_dependent') then
    alter table public.standard_template_tasks add constraint standard_template_tasks_not_self_dependent
      check (depends_on_task_id is null or depends_on_task_id <> id);
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_phases_id_org_unique') then
    alter table public.implementation_phases add constraint implementation_phases_id_org_unique unique (id, organization_id);
  end if;
end $$;

alter table public.implementation_tasks
  add column if not exists customer_id uuid,
  add column if not exists phase_id uuid,
  add column if not exists sort_order integer not null default 1,
  add column if not exists priority text not null default 'normal',
  add column if not exists expected_document text,
  add column if not exists depends_on_task_id uuid,
  add column if not exists comment text,
  add column if not exists completed_by uuid,
  add column if not exists blocked_reason text,
  add column if not exists archived_at timestamptz,
  add column if not exists created_by uuid;

update public.implementation_tasks t
set customer_id = i.customer_id,
    phase_id = p.id,
    created_by = coalesce(t.created_by, i.created_by)
from public.implementations i
join public.implementation_items ii on ii.id = t.item_id and ii.implementation_id = i.id and ii.organization_id = i.organization_id
join public.implementation_requirements ir on ir.id = ii.requirement_id and ir.implementation_id = i.id and ir.organization_id = i.organization_id
join public.implementation_clauses ic on ic.id = ir.clause_id and ic.implementation_id = i.id and ic.organization_id = i.organization_id
join public.implementation_phases p on p.id = ic.phase_id and p.implementation_id = i.id and p.organization_id = i.organization_id
where t.implementation_id = i.id and t.organization_id = i.organization_id;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_id_org_unique') then
    alter table public.implementation_tasks add constraint implementation_tasks_id_org_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_customer_org_fk') then
    alter table public.implementation_tasks add constraint implementation_tasks_customer_org_fk
      foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_phase_org_fk') then
    alter table public.implementation_tasks add constraint implementation_tasks_phase_org_fk
      foreign key (phase_id, organization_id) references public.implementation_phases(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_dependency_org_fk') then
    alter table public.implementation_tasks add constraint implementation_tasks_dependency_org_fk
      foreign key (depends_on_task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_not_self_dependent') then
    alter table public.implementation_tasks add constraint implementation_tasks_not_self_dependent
      check (depends_on_task_id is null or depends_on_task_id <> id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_priority_check') then
    alter table public.implementation_tasks add constraint implementation_tasks_priority_check
      check (priority in ('low','normal','high','urgent'));
  end if;
  alter table public.implementation_tasks drop constraint if exists implementation_tasks_status_check;
  alter table public.implementation_tasks add constraint implementation_tasks_status_check
    check (status in ('todo','in_progress','blocked','done','cancelled','archived'));
end $$;

alter table public.implementation_evidence add column if not exists task_id uuid;
alter table public.implementation_documents add column if not exists task_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_evidence_task_org_fk') then
    alter table public.implementation_evidence add constraint implementation_evidence_task_org_fk
      foreign key (task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_task_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_task_org_fk
      foreign key (task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict;
  end if;
end $$;

create index if not exists implementation_tasks_phase_idx
  on public.implementation_tasks(organization_id, implementation_id, phase_id, sort_order);
create index if not exists implementation_tasks_customer_idx
  on public.implementation_tasks(organization_id, customer_id, status);
create index if not exists implementation_tasks_due_idx
  on public.implementation_tasks(organization_id, due_date, status);
create index if not exists implementation_evidence_task_idx
  on public.implementation_evidence(organization_id, task_id, version desc);

-- Aprovação é uma entidade própria para não confundir status do item com decisão auditável.
create table if not exists public.implementation_approvals (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  entity_type text not null check (entity_type in ('item','task','evidence','document','implementation')),
  entity_id uuid not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  comment text,
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint implementation_approvals_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade
);
create index if not exists implementation_approvals_entity_idx
  on public.implementation_approvals(organization_id, implementation_id, entity_type, entity_id, created_at desc);

create table if not exists public.implementation_nonconformities (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  phase_id uuid,
  item_id uuid,
  task_id uuid,
  evidence_id uuid,
  title text not null check (length(trim(title)) >= 2),
  description text not null,
  severity text not null default 'minor' check (severity in ('observation','minor','major','critical')),
  status text not null default 'open' check (status in ('open','in_treatment','pending_validation','resolved','cancelled')),
  responsible_user_id uuid,
  due_date date,
  root_cause text,
  containment text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id),
  constraint implementation_nonconformities_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_nonconformities_phase_fk foreign key (phase_id, organization_id)
    references public.implementation_phases(id, organization_id) on delete restrict,
  constraint implementation_nonconformities_item_fk foreign key (item_id) references public.implementation_items(id) on delete restrict,
  constraint implementation_nonconformities_task_fk foreign key (task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict,
  constraint implementation_nonconformities_evidence_fk foreign key (evidence_id) references public.implementation_evidence(id) on delete restrict,
  constraint implementation_nonconformities_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict
);
create index if not exists implementation_nonconformities_status_idx
  on public.implementation_nonconformities(organization_id, implementation_id, status, due_date);

create table if not exists public.implementation_action_plans (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  nonconformity_id uuid,
  title text not null check (length(trim(title)) >= 2),
  action text not null,
  responsible_user_id uuid,
  due_date date,
  status text not null default 'planned' check (status in ('planned','in_progress','pending_validation','completed','cancelled')),
  completion_comment text,
  completed_at timestamptz,
  completed_by uuid references auth.users(id),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint implementation_action_plans_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_action_plans_nc_fk foreign key (nonconformity_id) references public.implementation_nonconformities(id) on delete restrict,
  constraint implementation_action_plans_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict
);
create index if not exists implementation_action_plans_status_idx
  on public.implementation_action_plans(organization_id, implementation_id, status, due_date);

alter table public.implementation_approvals enable row level security;
alter table public.implementation_nonconformities enable row level security;
alter table public.implementation_action_plans enable row level security;

do $$ declare t text; begin
  foreach t in array array['implementation_approvals','implementation_nonconformities','implementation_action_plans'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

-- Copia os metadados do modelo e deriva fase/cliente sem depender do frontend.
create or replace function public.enrich_implementation_task_traceability()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  update public.implementation_tasks t
  set customer_id = i.customer_id,
      phase_id = p.id,
      sort_order = coalesce(st.sort_order, t.sort_order),
      priority = coalesce(st.priority, t.priority),
      expected_document = coalesce(st.expected_document, t.expected_document),
      instructions = coalesce(st.instructions, t.instructions),
      evidence_required = coalesce(st.evidence_required, t.evidence_required),
      created_by = coalesce(t.created_by, i.created_by)
  from public.implementations i
  join public.implementation_items ii on ii.id = new.item_id and ii.implementation_id = i.id and ii.organization_id = i.organization_id
  join public.implementation_requirements ir on ir.id = ii.requirement_id and ir.implementation_id = i.id and ir.organization_id = i.organization_id
  join public.implementation_clauses ic on ic.id = ir.clause_id and ic.implementation_id = i.id and ic.organization_id = i.organization_id
  join public.implementation_phases p on p.id = ic.phase_id and p.implementation_id = i.id and p.organization_id = i.organization_id
  left join public.standard_template_tasks st on st.id = new.source_task_id
  where t.id = new.id and t.organization_id = new.organization_id;
  return new;
end;
$$;

drop trigger if exists implementation_tasks_traceability_after_insert on public.implementation_tasks;
create trigger implementation_tasks_traceability_after_insert
after insert on public.implementation_tasks
for each row execute function public.enrich_implementation_task_traceability();

