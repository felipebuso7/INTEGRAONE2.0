-- Correção não destrutiva para os objetos operacionais introduzidos em 029.
-- Não executa as alterações históricas de 029/030.
-- Requer: 001_foundation.sql, 023_documents_ged.sql e 028_non_iso_service_operations.sql.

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

    if not exists (
      select 1 from pg_policies
      where schemaname = 'public'
        and tablename = table_name
        and policyname = table_name || '_read_scoped'
    ) then
      execute format(
        'create policy %I on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))',
        table_name || '_read_scoped', table_name
      );
    end if;

    if not exists (
      select 1 from pg_policies
      where schemaname = 'public'
        and tablename = table_name
        and policyname = table_name || '_write_scoped'
    ) then
      execute format(
        'create policy %I on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))',
        table_name || '_write_scoped', table_name
      );
    end if;
  end loop;
end $$;
