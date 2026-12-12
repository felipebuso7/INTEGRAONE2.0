-- Integral One V2 — pacote SQL de recuperação remota
--
-- Este arquivo substitui a execução direta de 029/030: não contém DROP,
-- TRUNCATE ou DELETE e é reexecutável para os objetos desta recuperação.
-- Execute no SQL Editor autenticado do projeto Supabase correto.
-- Pré-requisitos: migrations 001, 014, 023 e 028 aplicadas.

begin;

do $$
begin
  if to_regclass('public.service_operations') is null
     or to_regclass('public.documents') is null
     or to_regclass('public.organization_members') is null then
    raise exception 'Dependência ausente: aplique as migrations 023 e 028 antes deste pacote.' using errcode = '42P01';
  end if;
end $$;

create table if not exists public.operational_service_tasks (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  title text not null,
  description text,
  assigned_user_id uuid not null,
  due_at timestamptz,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  completed_at timestamptz,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint operational_tasks_id_org_unique unique (id, organization_id),
  constraint operational_tasks_operation_org_fk foreign key (operation_id, organization_id)
    references public.service_operations(id, organization_id),
  constraint operational_tasks_assignee_org_fk foreign key (organization_id, assigned_user_id)
    references public.organization_members(organization_id, user_id)
);

create table if not exists public.operational_service_documents (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  document_id uuid not null,
  relation_type text not null default 'evidence' check (relation_type in ('evidence','report','aso','platform','other')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint operational_documents_id_org_unique unique (id, organization_id),
  constraint operational_documents_operation_org_fk foreign key (operation_id, organization_id)
    references public.service_operations(id, organization_id),
  constraint operational_documents_document_org_fk foreign key (document_id, organization_id)
    references public.documents(id, organization_id),
  constraint operational_documents_unique_link unique (operation_id, document_id)
);

create table if not exists public.operational_aso_records (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  professional_name text not null,
  professional_reference text,
  exam_type text not null check (exam_type in ('admissional','periodico','retorno','mudanca_funcao','demissional','complementar')),
  exam_date date not null,
  expires_at date,
  status text not null default 'pending' check (status in ('pending','fit','unfit','expired','cancelled')),
  document_id uuid,
  notes text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint operational_aso_id_org_unique unique (id, organization_id),
  constraint operational_aso_operation_org_fk foreign key (operation_id, organization_id)
    references public.service_operations(id, organization_id),
  constraint operational_aso_document_org_fk foreign key (document_id, organization_id)
    references public.documents(id, organization_id),
  constraint operational_aso_dates_check check (expires_at is null or expires_at >= exam_date),
  constraint operational_aso_unique_operation unique (operation_id)
);

create table if not exists public.operational_platform_records (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  platform_name text not null,
  account_reference text,
  access_status text not null default 'pending' check (access_status in ('pending','active','blocked','expired','cancelled')),
  last_checked_at timestamptz,
  expires_at date,
  notes text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint operational_platform_id_org_unique unique (id, organization_id),
  constraint operational_platform_operation_org_fk foreign key (operation_id, organization_id)
    references public.service_operations(id, organization_id),
  constraint operational_platform_unique_operation unique (operation_id)
);

create index if not exists operational_tasks_org_operation_idx
  on public.operational_service_tasks(organization_id, operation_id, status, due_at);
create index if not exists operational_documents_org_operation_idx
  on public.operational_service_documents(organization_id, operation_id, relation_type);
create index if not exists operational_aso_org_status_idx
  on public.operational_aso_records(organization_id, status, expires_at);
create index if not exists operational_platform_org_status_idx
  on public.operational_platform_records(organization_id, access_status, expires_at);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'operational_service_tasks',
    'operational_service_documents',
    'operational_aso_records',
    'operational_platform_records'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = table_name and policyname = table_name || '_read_scoped') then
      execute format('create policy %I on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', table_name || '_read_scoped', table_name);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = table_name and policyname = table_name || '_write_scoped') then
      execute format('create policy %I on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', table_name || '_write_scoped', table_name);
    end if;
  end loop;
end $$;

do $$
begin
  if to_regclass('public.project_tasks') is null then
    raise exception 'Dependência ausente: public.project_tasks. Aplique a migration 014 antes deste pacote.' using errcode = '42P01';
  end if;
end $$;

alter table public.project_tasks add column if not exists depends_on_task_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'project_tasks_id_org_unique') then
    alter table public.project_tasks add constraint project_tasks_id_org_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'project_tasks_dependency_org_fk') then
    alter table public.project_tasks add constraint project_tasks_dependency_org_fk
      foreign key (depends_on_task_id, organization_id)
      references public.project_tasks(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'project_tasks_not_self_dependent') then
    alter table public.project_tasks add constraint project_tasks_not_self_dependent
      check (depends_on_task_id is null or depends_on_task_id <> id);
  end if;
end $$;

create index if not exists project_tasks_dependency_idx
  on public.project_tasks(organization_id, depends_on_task_id);

create or replace function public.record_audit_event(
  p_event_type text,
  p_target_user_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id();
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  if p_event_type not in ('password_changed','organization_created','active_organization_changed','member_added','member_role_changed','member_status_changed','lead_converted_to_customer','team_created','team_updated','project_created','project_updated','project_archived','project_task_created','project_task_updated') then
    raise exception 'Evento de auditoria inválido.' using errcode='22023';
  end if;
  if v_org is null and p_event_type <> 'password_changed' then raise exception 'Organização ativa necessária.' using errcode='42501'; end if;
  insert into public.audit_events(actor_user_id, organization_id, event_type, target_user_id, metadata_json)
    values (auth.uid(), v_org, p_event_type, p_target_user_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

revoke all on function public.record_audit_event(text, uuid, jsonb) from public;
grant execute on function public.record_audit_event(text, uuid, jsonb) to authenticated;

-- Storage privado e policies aditivas (equivalente à migration 034).
insert into storage.buckets (id, name, public)
values ('integralone-documents', 'integralone-documents', false)
on conflict (id) do update set public = false;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_read') then
    create policy integralone_documents_recovery_read on storage.objects for select to authenticated using (
      bucket_id = 'integralone-documents' and (
        (split_part(name, '/', 1) = public.active_org_id()::text and public.is_org_member(public.active_org_id()))
        or exists (select 1 from public.customer_portal_members m where m.organization_id::text = split_part(name, '/', 1) and m.user_id = auth.uid() and m.status = 'active')
      )
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_insert') then
    create policy integralone_documents_recovery_insert on storage.objects for insert to authenticated with check (
      bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational'])
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_update') then
    create policy integralone_documents_recovery_update on storage.objects for update to authenticated
      using (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']))
      with check (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_delete') then
    create policy integralone_documents_recovery_delete on storage.objects for delete to authenticated using (
      bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational'])
    );
  end if;
end $$;

commit;
