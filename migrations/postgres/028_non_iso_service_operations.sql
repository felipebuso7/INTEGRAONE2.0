-- Operações de serviços não ISO: recorrente e avulso. Não destrutiva.
-- Requer migrations 014, 017 e 019.

create table if not exists public.service_operations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  execution_model_code text not null check (execution_model_code in ('OPERACAO_RECORRENTE','SERVICO_AVULSO')),
  customer_id uuid not null,
  contract_id uuid not null,
  service_id uuid not null,
  project_id uuid,
  name text not null,
  description text,
  status text not null default 'planned' check (status in ('planned','in_progress','blocked','completed','cancelled','archived')),
  responsible_user_id uuid not null,
  starts_at timestamptz,
  ends_at timestamptz,
  recurrence_rule text,
  recurrence_until timestamptz,
  report text,
  result text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint service_operations_id_org_unique unique (id, organization_id),
  constraint service_operations_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint service_operations_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint service_operations_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint service_operations_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint service_operations_model_org_fk foreign key (organization_id, execution_model_code) references public.service_execution_models(organization_id, code) on delete restrict,
  constraint service_operations_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint service_operations_dates_check check (ends_at is null or starts_at is null or ends_at >= starts_at),
  constraint service_operations_recurrence_check check (execution_model_code <> 'OPERACAO_RECORRENTE' or recurrence_rule is not null)
);

create table if not exists public.recurring_operation_routines (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  name text not null,
  description text,
  schedule_rule text not null,
  responsible_user_id uuid not null,
  status text not null default 'active' check (status in ('active','paused','archived')),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recurring_routines_id_org_unique unique (id, organization_id),
  constraint recurring_routines_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade,
  constraint recurring_routines_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint recurring_routines_operation_type_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade
);

create table if not exists public.recurring_operation_indicators (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  name text not null,
  target numeric(14,4),
  unit text not null,
  current_value numeric(14,4),
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recurring_indicators_id_org_unique unique (id, organization_id),
  constraint recurring_indicators_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade
);

create table if not exists public.recurring_operation_runs (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  routine_id uuid,
  run_date date not null,
  status text not null default 'planned' check (status in ('planned','performed','blocked','cancelled')),
  evidence_document_id uuid,
  notes text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recurring_runs_id_org_unique unique (id, organization_id),
  constraint recurring_runs_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade,
  constraint recurring_runs_routine_org_fk foreign key (routine_id, organization_id) references public.recurring_operation_routines(id, organization_id) on delete restrict,
  constraint recurring_runs_evidence_document_org_fk foreign key (evidence_document_id, organization_id) references public.documents(id, organization_id) on delete restrict,
  constraint recurring_runs_unique unique (operation_id, routine_id, run_date)
);

create table if not exists public.service_operation_history (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  organization_id uuid not null,
  action text not null,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  snapshot jsonb not null default '{}'::jsonb,
  constraint service_operation_history_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade
);

create index if not exists service_operations_org_model_status_idx on public.service_operations(organization_id, execution_model_code, status, updated_at desc);
create index if not exists recurring_routines_operation_idx on public.recurring_operation_routines(organization_id, operation_id, status);
create index if not exists recurring_indicators_operation_idx on public.recurring_operation_indicators(organization_id, operation_id, status);
create index if not exists recurring_runs_operation_date_idx on public.recurring_operation_runs(organization_id, operation_id, run_date desc);
create index if not exists service_operation_history_idx on public.service_operation_history(organization_id, operation_id, changed_at desc);

create or replace function public.record_service_operation_history()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.service_operation_history(operation_id, organization_id, action, changed_by, snapshot)
  values (new.id, new.organization_id,
    case when tg_op = 'INSERT' then 'created' when new.status = 'archived' then 'archived' else 'updated' end,
    coalesce(auth.uid(), new.updated_by), to_jsonb(new));
  return new;
end;
$$;
revoke all on function public.record_service_operation_history() from public;
drop trigger if exists service_operations_history on public.service_operations;
create trigger service_operations_history after insert or update on public.service_operations for each row execute function public.record_service_operation_history();

do $$ declare t text; begin
  foreach t in array array['service_operations','recurring_operation_routines','recurring_operation_indicators','recurring_operation_runs','service_operation_history'] loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = t || '_read_scoped') then
      execute format('create policy %I on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t || '_read_scoped', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = t || '_write_scoped') then
      execute format('create policy %I on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t || '_write_scoped', t);
    end if;
  end loop;
end $$;
