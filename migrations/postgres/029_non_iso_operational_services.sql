-- Serviços operacionais não ISO: ASO, documentação, plataformas de terceiros e outros.
-- Não destrutiva. Requer 019, 023 e 028.

do $$
declare
  constraint_row record;
begin
  -- As constraints antigas apenas enumeravam os modelos iniciais. Elas são
  -- substituídas por uma enumeração ampliada, sem alterar registros.
  for constraint_row in
    select conname, conrelid::regclass as relation_name
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.service_execution_models'::regclass,
                       'public.contract_items'::regclass,
                       'public.service_operations'::regclass)
      and pg_get_constraintdef(oid) like '%SERVICO_AVULSO%'
  loop
    execute format('alter table %s drop constraint if exists %I', constraint_row.relation_name, constraint_row.conname);
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'service_execution_models_code_check') then
    alter table public.service_execution_models add constraint service_execution_models_code_check
      check (code in ('IMPLANTACAO_ISO','TREINAMENTO','ALOCACAO_PROFISSIONAL','OPERACAO_RECORRENTE','SERVICO_AVULSO','ASO','DOCUMENTACAO','PLATAFORMA_TERCEIROS','OUTRO_SERVICO_OPERACIONAL'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'contract_items_execution_model_code_check') then
    alter table public.contract_items add constraint contract_items_execution_model_code_check
      check (execution_model_code in ('IMPLANTACAO_ISO','TREINAMENTO','ALOCACAO_PROFISSIONAL','OPERACAO_RECORRENTE','SERVICO_AVULSO','ASO','DOCUMENTACAO','PLATAFORMA_TERCEIROS','OUTRO_SERVICO_OPERACIONAL'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'service_operations_execution_model_code_check') then
    alter table public.service_operations add constraint service_operations_execution_model_code_check
      check (execution_model_code in ('OPERACAO_RECORRENTE','SERVICO_AVULSO','ASO','DOCUMENTACAO','PLATAFORMA_TERCEIROS','OUTRO_SERVICO_OPERACIONAL'));
  end if;
end $$;

alter table public.services alter column execution_model_code set default 'SERVICO_AVULSO';
alter table public.contract_items alter column execution_model_code set default 'SERVICO_AVULSO';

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
  constraint operational_tasks_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade,
  constraint operational_tasks_assignee_org_fk foreign key (organization_id, assigned_user_id) references public.organization_members(organization_id, user_id) on delete restrict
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
  constraint operational_documents_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade,
  constraint operational_documents_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete restrict,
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
  constraint operational_aso_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade,
  constraint operational_aso_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete restrict,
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
  constraint operational_platform_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete cascade,
  constraint operational_platform_unique_operation unique (operation_id)
);

create index if not exists operational_tasks_org_operation_idx on public.operational_service_tasks(organization_id, operation_id, status, due_at);
create index if not exists operational_documents_org_operation_idx on public.operational_service_documents(organization_id, operation_id, relation_type);
create index if not exists operational_aso_org_status_idx on public.operational_aso_records(organization_id, status, expires_at);
create index if not exists operational_platform_org_status_idx on public.operational_platform_records(organization_id, access_status, expires_at);

create or replace function public.ensure_default_execution_models()
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_user uuid := auth.uid();
begin
  if v_user is null or v_org is null or not public.is_org_member(v_org) then raise exception using errcode='42501', message='Organização ativa inválida.'; end if;
  insert into public.service_execution_models (organization_id, code, name, description, created_by, updated_by)
  select v_org, v.code, v.name, v.description, v_user, v_user
  from (values
    ('IMPLANTACAO_ISO','Implantação ISO','Execução estruturada por norma, tarefas e evidências.'),
    ('TREINAMENTO','Treinamento','Execução por agenda, participantes, presença e evidências.'),
    ('ALOCACAO_PROFISSIONAL','Alocação profissional','Execução por profissional, período e capacidade contratada.'),
    ('OPERACAO_RECORRENTE','Operação recorrente','Execução contínua com ritos, agenda e indicadores.'),
    ('SERVICO_AVULSO','Serviço avulso','Execução pontual vinculada ao escopo contratado.'),
    ('ASO','Gestão de ASO','Controle de exames ocupacionais, validade e evidências.'),
    ('DOCUMENTACAO','Documentação operacional','Produção, revisão e entrega de documentação operacional.'),
    ('PLATAFORMA_TERCEIROS','Plataformas de terceiros','Gestão de acessos, vencimentos e verificações em plataformas.'),
    ('OUTRO_SERVICO_OPERACIONAL','Outro serviço operacional','Execução operacional contratável com tarefas e evidências.')
  ) as v(code,name,description) on conflict (organization_id, code) do nothing;
end;
$$;
revoke all on function public.ensure_default_execution_models() from public;
grant execute on function public.ensure_default_execution_models() to authenticated;

do $$ declare t text; begin
  foreach t in array array['operational_service_tasks','operational_service_documents','operational_aso_records','operational_platform_records'] loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname=t||'_read_scoped') then
      execute format('create policy %I on public.%I for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id))', t||'_read_scoped', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname=t||'_write_scoped') then
      execute format('create policy %I on public.%I for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational''])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational'']))', t||'_write_scoped', t);
    end if;
  end loop;
end $$;
