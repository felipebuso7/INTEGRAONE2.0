-- Reconcile missing structures without changing existing records or replacing status constraints.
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
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_id_dependency_org_unique') then
    alter table public.standard_template_tasks add constraint standard_template_tasks_id_dependency_org_unique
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

create unique index if not exists implementation_items_iso_link_109 on public.implementation_items(id,organization_id,implementation_id);
create unique index if not exists implementation_evidence_iso_link_109 on public.implementation_evidence(id,organization_id,implementation_id);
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
  constraint implementation_nonconformities_item_fk foreign key (item_id,organization_id,implementation_id) references public.implementation_items(id,organization_id,implementation_id) on delete restrict,
  constraint implementation_nonconformities_task_fk foreign key (task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict,
  constraint implementation_nonconformities_evidence_fk foreign key (evidence_id,organization_id,implementation_id) references public.implementation_evidence(id,organization_id,implementation_id) on delete restrict,
  constraint implementation_nonconformities_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict
);
create index if not exists implementation_nonconformities_status_idx
  on public.implementation_nonconformities(organization_id, implementation_id, status, due_date);

create unique index if not exists implementation_nonconformities_iso_link_109 on public.implementation_nonconformities(id,organization_id,implementation_id);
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
  constraint implementation_action_plans_nc_fk foreign key (nonconformity_id,organization_id,implementation_id) references public.implementation_nonconformities(id,organization_id,implementation_id) on delete restrict,
  constraint implementation_action_plans_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict
);
create index if not exists implementation_action_plans_status_idx
  on public.implementation_action_plans(organization_id, implementation_id, status, due_date);

create table if not exists public.implementation_questions (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  item_id uuid not null,
  question text not null check (length(trim(question)) >= 2),
  guidance text,
  answer text,
  responsible_user_id uuid,
  status text not null default 'not_started' check (status in ('not_started','in_progress','awaiting_evidence','in_review','needs_correction','approved','completed','blocked')),
  answered_by uuid references auth.users(id),
  answered_at timestamptz,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint implementation_questions_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_questions_item_fk foreign key (item_id,organization_id,implementation_id) references public.implementation_items(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_questions_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict
);
create index if not exists implementation_questions_item_idx
  on public.implementation_questions(organization_id, implementation_id, item_id, status);

alter table public.implementation_evidence
  add column if not exists question_id uuid,
  add column if not exists description text;

create unique index if not exists implementation_questions_iso_link_109 on public.implementation_questions(id,organization_id,implementation_id);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_evidence_question_fk') then
    alter table public.implementation_evidence add constraint implementation_evidence_question_fk
      foreign key (question_id,organization_id,implementation_id) references public.implementation_questions(id,organization_id,implementation_id) on delete restrict;
  end if;
end $$;

alter table public.implementation_nonconformities
  add column if not exists corrective_action text,
  add column if not exists approval_status text not null default 'pending';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_nonconformities_approval_status_check') then
    alter table public.implementation_nonconformities add constraint implementation_nonconformities_approval_status_check
      check (approval_status in ('pending','approved','rejected'));
  end if;
end $$;

alter table public.implementation_action_plans
  add column if not exists expected_evidence text,
  add column if not exists priority text not null default 'normal',
  add column if not exists approval_status text not null default 'pending';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_action_plans_priority_check') then
    alter table public.implementation_action_plans add constraint implementation_action_plans_priority_check
      check (priority in ('low','normal','high','urgent'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_action_plans_approval_status_check') then
    alter table public.implementation_action_plans add constraint implementation_action_plans_approval_status_check
      check (approval_status in ('pending','approved','rejected'));
  end if;
end $$;

create index if not exists implementation_evidence_question_idx
  on public.implementation_evidence(organization_id, implementation_id, question_id, status);


alter table public.implementation_documents
  add column if not exists document_type text,
  add column if not exists phase_id uuid,
  add column if not exists customer_id uuid,
  add column if not exists version integer not null default 1,
  add column if not exists author_user_id uuid,
  add column if not exists approver_user_id uuid,
  add column if not exists approved_at timestamptz,
  add column if not exists review_periodicity text not null default 'none',
  add column if not exists next_review_date date,
  add column if not exists review_comment text,
  add column if not exists storage_path text,
  add column if not exists file_name text,
  add column if not exists file_size bigint,
  add column if not exists mime_type text,
  add column if not exists uploaded_by uuid,
  add column if not exists uploaded_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_phase_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_phase_org_fk
      foreign key (phase_id, organization_id) references public.implementation_phases(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_customer_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_customer_org_fk
      foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_author_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_author_org_fk
      foreign key (organization_id, author_user_id) references public.organization_members(organization_id, user_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_approver_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_approver_org_fk
      foreign key (organization_id, approver_user_id) references public.organization_members(organization_id, user_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_review_periodicity_check') then
    alter table public.implementation_documents add constraint implementation_documents_review_periodicity_check
      check (review_periodicity in ('none','monthly','quarterly','semiannual','annual','custom'));
  end if;
end $$;

create unique index if not exists implementation_documents_iso_link_109 on public.implementation_documents(id,organization_id,implementation_id);
create table if not exists public.implementation_document_versions (
  id uuid primary key default gen_random_uuid(),
  implementation_document_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  version integer not null check (version > 0),
  file_name text not null check (length(trim(file_name)) >= 1),
  content_type text not null check (length(trim(content_type)) >= 3),
  file_size bigint not null check (file_size > 0),
  storage_path text not null unique,
  checksum text,
  status text not null default 'sent' check (status in ('sent','in_review','needs_correction','approved','obsolete')),
  comment text,
  uploaded_by uuid not null,
  uploaded_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_comment text,
  constraint implementation_doc_versions_document_fk foreign key (implementation_document_id,organization_id,implementation_id) references public.implementation_documents(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_doc_versions_impl_org_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_doc_versions_uploader_fk foreign key (organization_id, uploaded_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_doc_versions_reviewer_fk foreign key (organization_id, reviewed_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_doc_versions_number_unique unique (implementation_document_id, version),
  constraint implementation_doc_versions_path_org_check check (storage_path like (organization_id::text || '/%'))
);

create table if not exists public.implementation_document_history (
  id uuid primary key default gen_random_uuid(),
  implementation_document_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  version integer,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint implementation_doc_history_document_fk foreign key (implementation_document_id,organization_id,implementation_id) references public.implementation_documents(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_doc_history_impl_org_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade
);

create index if not exists implementation_documents_review_idx
  on public.implementation_documents(organization_id, implementation_id, next_review_date, status);
create index if not exists implementation_doc_versions_lookup_idx
  on public.implementation_document_versions(organization_id, implementation_id, implementation_document_id, version desc);
create index if not exists implementation_doc_history_lookup_idx
  on public.implementation_document_history(organization_id, implementation_id, implementation_document_id, changed_at desc);

-- Preenche cliente e fase para documentos já existentes e para novos documentos
-- copiados automaticamente da estrutura da implantação.
create or replace function public.enrich_implementation_document_context()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  update public.implementation_documents d
  set customer_id = i.customer_id,
      phase_id = p.id
  from public.implementations i
  join public.implementation_items ii on ii.id = new.item_id and ii.implementation_id = i.id and ii.organization_id = i.organization_id
  join public.implementation_requirements ir on ir.id = ii.requirement_id and ir.implementation_id = i.id and ir.organization_id = i.organization_id
  join public.implementation_clauses ic on ic.id = ir.clause_id and ic.implementation_id = i.id and ic.organization_id = i.organization_id
  join public.implementation_phases p on p.id = ic.phase_id and p.implementation_id = i.id and p.organization_id = i.organization_id
  where d.id = new.id and d.implementation_id = i.id and d.organization_id = i.organization_id;
  return new;
end;
$$;

create trigger implementation_documents_context_after_insert
after insert on public.implementation_documents
for each row execute function public.enrich_implementation_document_context();

alter table public.implementation_events
  add column if not exists customer_id uuid,
  add column if not exists agenda_event_id uuid,
  add column if not exists agenda text,
  add column if not exists objective text,
  add column if not exists decisions text,
  add column if not exists risks text,
  add column if not exists opportunities text,
  add column if not exists actions text,
  add column if not exists minutes_status text not null default 'not_started',
  add column if not exists minutes_version integer not null default 0,
  add column if not exists completed_by uuid,
  add column if not exists completed_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_events_customer_org_fk') then
    alter table public.implementation_events add constraint implementation_events_customer_org_fk
      foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_events_minutes_status_check') then
    alter table public.implementation_events add constraint implementation_events_minutes_status_check
      check (minutes_status in ('not_started','draft','submitted','approved','needs_correction'));
  end if;
end $$;

create unique index if not exists implementation_events_iso_link_109 on public.implementation_events(id,organization_id,implementation_id);
create table if not exists public.implementation_event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  user_id uuid,
  external_name text,
  external_email text,
  role_name text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint implementation_event_participant_event_fk foreign key (event_id,organization_id,implementation_id) references public.implementation_events(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_event_participant_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_event_participant_member_fk foreign key (organization_id, user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_event_participant_target_check check (user_id is not null or length(trim(coalesce(external_name,''))) >= 2)
);

create table if not exists public.implementation_event_minutes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft','submitted','approved','needs_correction')),
  content text not null default '',
  decisions text,
  risks text,
  opportunities text,
  actions text,
  comment text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  approved_by uuid,
  approved_at timestamptz,
  constraint implementation_event_minutes_event_fk foreign key (event_id,organization_id,implementation_id) references public.implementation_events(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_event_minutes_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_event_minutes_approver_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_event_minutes_unique unique (event_id, version)
);

create table if not exists public.implementation_event_attachments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  file_name text not null,
  content_type text not null,
  file_size bigint not null check (file_size > 0),
  storage_path text not null unique,
  uploaded_by uuid not null references auth.users(id),
  uploaded_at timestamptz not null default now(),
  constraint implementation_event_attachment_event_fk foreign key (event_id,organization_id,implementation_id) references public.implementation_events(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_event_attachment_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_event_attachment_path_org_check check (storage_path like (organization_id::text || '/%'))
);

create table if not exists public.implementation_event_history (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint implementation_event_history_event_fk foreign key (event_id,organization_id,implementation_id) references public.implementation_events(id,organization_id,implementation_id) on delete cascade,
  constraint implementation_event_history_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade
);

create index if not exists implementation_events_customer_idx on public.implementation_events(organization_id, customer_id, starts_at, status);
create index if not exists implementation_event_minutes_lookup_idx on public.implementation_event_minutes(organization_id, implementation_id, event_id, version desc);
create index if not exists implementation_event_history_lookup_idx on public.implementation_event_history(organization_id, implementation_id, event_id, changed_at desc);
create index if not exists implementation_event_attachments_lookup_idx on public.implementation_event_attachments(organization_id, implementation_id, event_id, uploaded_at desc);

-- All child rows require a visible parent in the active tenant.
do $security$
declare t text;
begin
 foreach t in array array['implementation_approvals',
 'implementation_nonconformities',
 'implementation_action_plans',
 'implementation_questions',
 'implementation_document_versions',
 'implementation_document_history',
 'implementation_event_participants',
 'implementation_event_minutes',
 'implementation_event_attachments',
 'implementation_event_history'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update on public.%I to authenticated',t);
  execute format('create policy iso_parent_guard on public.%I as restrictive for all to authenticated using (
   organization_id=public.active_org_id() and exists(select 1 from public.implementations i
   where i.id=%I.implementation_id and i.organization_id=%I.organization_id and public.integral_client_scope(i.organization_id,i.customer_id,null)))',t,t,t);
  execute format('create policy iso_team_read on public.%I for select to authenticated using (public.is_org_member(organization_id))',t);
  execute format('create policy iso_team_write on public.%I for all to authenticated using (
   public.has_org_role(organization_id,array[''admin'',''manager'',''operational'']))',t);
 end loop;
end $security$;
