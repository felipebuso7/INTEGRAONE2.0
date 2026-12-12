-- Jornadas operacionais versionadas por item contratado. Não destrutiva.
-- Requer 019 (modelos), 017 (contratos/itens), 003 (clientes) e 001 (membros).

alter table public.service_execution_models
  add column if not exists definition jsonb not null default '{}'::jsonb;

create or replace function public.default_service_execution_definition(p_code text)
returns jsonb language sql immutable
as $$
  select case p_code
    when 'TREINAMENTO' then '{"journeyType":"training","measurementRules":{"eligibleAfter":"completed","unit":"class"},"stages":[{"code":"kickoff","name":"Kickoff","order":1,"items":[{"code":"training_need","type":"information","title":"Registrar a necessidade do treinamento","required":true,"order":1},{"code":"kickoff_meeting","type":"appointment","title":"Agendar kickoff","required":true,"order":2}]},{"code":"planning","name":"Planejamento","order":2,"items":[{"code":"training_schedule","type":"task","title":"Definir data, local e instrutor","required":true,"order":1},{"code":"training_content","type":"information","title":"Definir conteúdo programático","required":true,"order":2}]},{"code":"execution","name":"Execução","order":3,"items":[{"code":"training_delivery","type":"task","title":"Realizar treinamento","required":true,"order":1},{"code":"attendance_list","type":"document","title":"Enviar lista de presença","required":true,"order":2},{"code":"instructor_report","type":"document","title":"Enviar relatório do instrutor","required":true,"order":3}]},{"code":"evidence","name":"Evidências","order":4,"items":[{"code":"validate_evidence","type":"approval","title":"Validar evidências do treinamento","required":true,"order":1}]},{"code":"closing","name":"Encerramento","order":5,"items":[{"code":"close_training","type":"approval","title":"Validar encerramento para medição","required":true,"order":1}]}]}'::jsonb
    when 'ALOCACAO_PROFISSIONAL' then '{"journeyType":"technician_allocation","measurementRules":{"eligibleAfter":"approved","unit":"hour"},"stages":[{"code":"kickoff","name":"Kickoff","order":1,"items":[{"code":"allocation_scope","type":"information","title":"Registrar escopo da alocação","required":true,"order":1},{"code":"allocation_need","type":"information","title":"Registrar necessidade do cliente","required":true,"order":2}]},{"code":"planning","name":"Planejamento","order":2,"items":[{"code":"workplace_setup","type":"task","title":"Definir obra, posto e escala","required":true,"order":1},{"code":"technician_assignment","type":"task","title":"Selecionar técnico responsável","required":true,"order":2}]},{"code":"execution","name":"Alocação","order":3,"items":[{"code":"allocation_active","type":"task","title":"Ativar alocação no período","required":true,"order":1},{"code":"attendance_control","type":"evidence","title":"Registrar apontamentos do período","required":true,"order":2}]},{"code":"approval","name":"Aprovação","order":4,"items":[{"code":"manager_review","type":"approval","title":"Validar execução pelo gestor","required":true,"order":1}]},{"code":"closing","name":"Encerramento","order":5,"items":[{"code":"close_allocation","type":"approval","title":"Encerrar período para medição","required":true,"order":1}]}]}'::jsonb
    else '{}'::jsonb
  end
$$;

update public.service_execution_models
set definition = public.default_service_execution_definition(code), updated_at = now()
where code in ('TREINAMENTO','ALOCACAO_PROFISSIONAL') and definition = '{}'::jsonb;

create table if not exists public.service_execution_instances (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_item_id uuid not null,
  contract_id uuid not null,
  customer_id uuid not null,
  service_id uuid not null,
  project_id uuid,
  execution_model_id uuid not null,
  execution_model_code text not null,
  model_version integer not null check (model_version > 0),
  model_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'planned' check (status in ('planned','in_progress','blocked','completed','cancelled','archived')),
  responsible_user_id uuid,
  department_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  progress numeric(5,2) not null default 0 check (progress >= 0 and progress <= 100),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_execution_instances_id_org_unique unique (id, organization_id),
  constraint service_execution_instances_contract_item_fk foreign key (contract_item_id, organization_id) references public.contract_items(id, organization_id) on delete restrict,
  constraint service_execution_instances_contract_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint service_execution_instances_customer_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint service_execution_instances_service_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint service_execution_instances_project_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint service_execution_instances_model_fk foreign key (execution_model_id, organization_id) references public.service_execution_models(id, organization_id) on delete restrict,
  constraint service_execution_instances_model_code_fk foreign key (organization_id, execution_model_code) references public.service_execution_models(organization_id, code) on delete restrict,
  constraint service_execution_instances_responsible_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint service_execution_instances_item_unique unique (organization_id, contract_item_id)
);

create table if not exists public.service_execution_instance_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  instance_id uuid not null,
  stage_code text not null,
  stage_name text not null,
  item_code text not null,
  item_type text not null check (item_type in ('information','task','document','evidence','approval','appointment')),
  title text not null,
  required boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'not_started' check (status in ('not_started','in_progress','awaiting_customer','awaiting_consultant','submitted','needs_correction','approved','completed','blocked','archived')),
  assigned_user_id uuid,
  due_at timestamptz,
  value jsonb not null default '{}'::jsonb,
  definition_snapshot jsonb not null default '{}'::jsonb,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_execution_instance_items_id_org_unique unique (id, organization_id),
  constraint service_execution_instance_items_instance_fk foreign key (instance_id, organization_id) references public.service_execution_instances(id, organization_id) on delete cascade,
  constraint service_execution_instance_items_assignee_fk foreign key (organization_id, assigned_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint service_execution_instance_items_unique unique (organization_id, instance_id, item_code)
);

create table if not exists public.service_execution_instance_history (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, instance_id uuid not null,
  action text not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null default '{}'::jsonb,
  constraint service_execution_instance_history_fk foreign key (instance_id, organization_id) references public.service_execution_instances(id, organization_id) on delete cascade
);

create index if not exists service_execution_instances_scope_idx on public.service_execution_instances(organization_id, customer_id, contract_id, execution_model_code, status);
create index if not exists service_execution_instance_items_status_idx on public.service_execution_instance_items(organization_id, instance_id, status, due_at);

create or replace function public.create_service_execution_instance_from_contract_item()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_model public.service_execution_models%rowtype; v_contract public.contracts%rowtype; v_instance uuid; v_stage jsonb; v_item jsonb; v_actor uuid;
begin
  if new.status <> 'active' then return new; end if;
  select * into v_model from public.service_execution_models where organization_id = new.organization_id and code = new.execution_model_code and status = 'active';
  if not found then raise exception using errcode='23503', message='Modelo operacional ativo não encontrado para o serviço contratado.'; end if;
  select * into v_contract from public.contracts where id = new.contract_id and organization_id = new.organization_id;
  if not found then raise exception using errcode='23503', message='Contrato do serviço contratado não encontrado.'; end if;
  v_actor := coalesce(auth.uid(), new.created_by);
  insert into public.service_execution_instances(organization_id, contract_item_id, contract_id, customer_id, service_id, execution_model_id, execution_model_code, model_version, model_snapshot, created_by, updated_by)
  values(new.organization_id, new.id, new.contract_id, v_contract.customer_id, new.service_id, v_model.id, v_model.code, v_model.version, jsonb_build_object('id',v_model.id,'code',v_model.code,'name',v_model.name,'version',v_model.version,'definition',v_model.definition), v_actor, v_actor)
  on conflict (organization_id, contract_item_id) do nothing returning id into v_instance;
  if v_instance is not null then
    for v_stage in select value from jsonb_array_elements(coalesce(v_model.definition->'stages','[]'::jsonb)) loop
      for v_item in select value from jsonb_array_elements(coalesce(v_stage->'items','[]'::jsonb)) loop
        insert into public.service_execution_instance_items(organization_id, instance_id, stage_code, stage_name, item_code, item_type, title, required, sort_order, definition_snapshot, created_by, updated_by)
        values(new.organization_id, v_instance, v_stage->>'code', coalesce(v_stage->>'name',v_stage->>'code'), v_item->>'code', coalesce(v_item->>'type','task'), v_item->>'title', coalesce((v_item->>'required')::boolean,false), coalesce((v_stage->>'order')::integer,0)*1000+coalesce((v_item->>'order')::integer,0), v_item, v_actor, v_actor);
      end loop;
    end loop;
    insert into public.service_execution_instance_history(organization_id, instance_id, action, changed_by, snapshot) values(new.organization_id, v_instance, 'created', v_actor, jsonb_build_object('model_version',v_model.version,'model_code',v_model.code));
  end if;
  return new;
end;
$$;

drop trigger if exists contract_item_service_execution_instance on public.contract_items;
create trigger contract_item_service_execution_instance after insert or update of service_id, execution_model_code, status on public.contract_items for each row execute function public.create_service_execution_instance_from_contract_item();

-- Reprocessa apenas itens ativos já contratados para preencher a nova camada sem duplicar instâncias.
update public.contract_items set execution_model_code=execution_model_code where status='active';

alter table public.service_execution_instances enable row level security;
alter table public.service_execution_instance_items enable row level security;
alter table public.service_execution_instance_history enable row level security;

drop policy if exists service_execution_instances_read on public.service_execution_instances;
create policy service_execution_instances_read on public.service_execution_instances for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists service_execution_instances_write on public.service_execution_instances;
create policy service_execution_instances_write on public.service_execution_instances for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','consultant','operational'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','consultant','operational']));
drop policy if exists service_execution_instance_items_read on public.service_execution_instance_items;
create policy service_execution_instance_items_read on public.service_execution_instance_items for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists service_execution_instance_items_write on public.service_execution_instance_items;
create policy service_execution_instance_items_write on public.service_execution_instance_items for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','consultant','operational'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','consultant','operational']));
drop policy if exists service_execution_instance_history_read on public.service_execution_instance_history;
create policy service_execution_instance_history_read on public.service_execution_instance_history for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));

comment on table public.service_execution_instances is 'Instância operacional versionada, criada automaticamente por item de contrato; não depende de alterações futuras no modelo.';
comment on table public.service_execution_instance_items is 'Cópia persistida das etapas e itens do modelo no momento da contratação.';

create or replace function public.ensure_default_execution_models()
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_user uuid := auth.uid();
begin
  if v_user is null or v_org is null or not public.is_org_member(v_org) then raise exception using errcode='42501', message='Organização ativa inválida.'; end if;
  insert into public.service_execution_models (organization_id, code, name, description, definition, created_by, updated_by)
  select v_org, v.code, v.name, v.description, public.default_service_execution_definition(v.code), v_user, v_user
  from (values
    ('IMPLANTACAO_ISO','Implantação ISO','Execução estruturada por norma, tarefas e evidências.'),
    ('TREINAMENTO','Treinamento','Execução por agenda, participantes, presença e evidências.'),
    ('ALOCACAO_PROFISSIONAL','Alocação profissional','Execução por profissional, período e capacidade contratada.'),
    ('OPERACAO_RECORRENTE','Operação recorrente','Execução contínua com ritos, agenda e indicadores.'),
    ('SERVICO_AVULSO','Serviço avulso','Execução pontual vinculada ao escopo contratado.')
  ) as v(code,name,description) on conflict (organization_id, code) do nothing;
  update public.service_execution_models set definition=public.default_service_execution_definition(code), updated_at=now()
    where organization_id=v_org and code in ('TREINAMENTO','ALOCACAO_PROFISSIONAL') and definition='{}'::jsonb;
end;
$$;
revoke all on function public.ensure_default_execution_models() from public;
grant execute on function public.ensure_default_execution_models() to authenticated;
