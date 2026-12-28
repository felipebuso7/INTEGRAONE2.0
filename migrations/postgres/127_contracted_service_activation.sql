-- D03: a origem comercial permanece privada. A execução usa vínculos locais e um
-- identificador opaco, sem reproduzir valores ou contratos no ambiente do cliente.
alter table public.contracts add constraint contracts_customer_chain_127 unique (id,organization_id,customer_id);
alter table public.contract_items add constraint contract_items_chain_127 unique (id,organization_id,contract_id,service_id);
alter table public.customer_environments add constraint customer_environments_chain_127 unique (customer_id,organization_id,environment_id);

-- Mantém contratos já existentes no caminho legado até a reconciliação individual.
create table public.legacy_operational_contracts_127 (
  contract_id uuid primary key references public.contracts(id) on delete cascade
);
insert into public.legacy_operational_contracts_127 select id from public.contracts;
alter table public.legacy_operational_contracts_127 enable row level security;
revoke all on public.legacy_operational_contracts_127 from public,anon,authenticated;

create table public.customer_operational_accounts (
  environment_id uuid primary key references public.customer_environments(environment_id),
  operational_customer_id uuid not null,
  foreign key (operational_customer_id,environment_id) references public.customers(id,organization_id),
  unique (operational_customer_id,environment_id)
);

create table public.contracted_service_activations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  customer_id uuid not null,
  contract_id uuid not null,
  contract_item_id uuid not null unique,
  service_id uuid not null,
  environment_id uuid not null,
  operational_customer_id uuid not null,
  activated_by uuid not null references auth.users(id),
  activated_at timestamptz not null default now(),
  source_version_id uuid references public.standard_versions(id),
  unique (id,environment_id,operational_customer_id),
  foreign key (contract_id,organization_id,customer_id) references public.contracts(id,organization_id,customer_id),
  foreign key (contract_item_id,organization_id,contract_id,service_id) references public.contract_items(id,organization_id,contract_id,service_id),
  foreign key (customer_id,organization_id,environment_id) references public.customer_environments(customer_id,organization_id,environment_id),
  foreign key (operational_customer_id,environment_id) references public.customer_operational_accounts(operational_customer_id,environment_id)
);
create index contracted_activations_contract_127 on public.contracted_service_activations(organization_id,contract_id);
alter table public.customer_operational_accounts enable row level security;
alter table public.contracted_service_activations enable row level security;
revoke all on public.customer_operational_accounts,public.contracted_service_activations from public,anon,authenticated;

alter table public.service_execution_instances
  alter column contract_id drop not null,
  alter column contract_item_id drop not null,
  alter column service_id drop not null,
  add column activation_id uuid unique,
  add column service_name text,
  add foreign key (activation_id,organization_id,customer_id)
    references public.contracted_service_activations(id,environment_id,operational_customer_id),
  add constraint execution_origin_127 check (
    (activation_id is null and contract_id is not null and contract_item_id is not null and service_id is not null)
    or (activation_id is not null and contract_id is null and contract_item_id is null and service_id is null));
alter table public.implementations add column activation_id uuid unique,
  add foreign key (activation_id,organization_id,customer_id)
    references public.contracted_service_activations(id,environment_id,operational_customer_id),
  add constraint implementation_origin_127 check (activation_id is null or (contract_id is null and contract_item_id is null));

-- Os vínculos só são escritos pelo provisionador. A manutenção operacional continua pelas políticas existentes.
create function public.guard_service_activation_link() returns trigger
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
begin
  if tg_op='DELETE' then
    if old.activation_id is not null then raise insufficient_privilege using message='Arquive a execução para preservar a rastreabilidade.'; end if;
    return old;
  end if;
  if current_user in ('authenticated','anon','service_role') then
    if tg_op='INSERT' then
      if new.activation_id is not null then raise insufficient_privilege; end if;
    elsif old.activation_id is distinct from new.activation_id
       or (old.activation_id is not null and (old.organization_id,old.customer_id)
           is distinct from (new.organization_id,new.customer_id)) then
      raise insufficient_privilege;
    end if;
  end if;
  return new;
end $$;
create trigger service_execution_activation_guard before insert or update or delete on public.service_execution_instances
for each row execute function public.guard_service_activation_link();
create trigger implementation_activation_guard before insert or update or delete on public.implementations
for each row execute function public.guard_service_activation_link();

-- O cliente operacional não é um segundo cadastro comercial. Guarda apenas o
-- nome de exibição e o responsável local para as FKs e políticas preexistentes.
create function public.get_operational_customer(p_environment uuid,p_actor uuid) returns uuid
language plpgsql security invoker set search_path=pg_catalog,public,pg_temp as $$
declare link public.customer_environments%rowtype; local_customer uuid;
begin
  select * into strict link from public.customer_environments where environment_id=p_environment for update;
  select operational_customer_id into local_customer from public.customer_operational_accounts where environment_id=p_environment;
  if found then return local_customer; end if;
  insert into public.customers(organization_id,legal_name,responsible_user_id,status,converted_by)
  select p_environment,c.legal_name,link.administrator_id,'active',p_actor from public.customers c
  where c.id=link.customer_id and c.organization_id=link.organization_id
  returning id into strict local_customer;
  insert into public.customer_operational_accounts values(p_environment,local_customer);
  return local_customer;
end $$;
revoke all on function public.get_operational_customer(uuid,uuid) from public,anon,authenticated;

create function public.activate_contracted_service(p_contract uuid,p_item uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid:=public.active_org_id(); actor uuid:=auth.uid();
  agreement public.contracts%rowtype; item public.contract_items%rowtype;
  service public.services%rowtype; link public.customer_environments%rowtype;
  activation public.contracted_service_activations%rowtype;
  source_model public.service_execution_models%rowtype; local_model uuid;
  source_version public.standard_versions%rowtype; execution uuid; implementation uuid;
  local_customer uuid; stage jsonb; step jsonb;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then
    raise insufficient_privilege using message='Somente a administração central pode ativar o serviço.';
  end if;
  select * into strict agreement from public.contracts where id=p_contract and organization_id=org for update;
  if public.has_dedicated_customer_environment(org) then raise insufficient_privilege; end if;
  if agreement.status<>'active' then raise check_violation using message='Ative o contrato antes de ativar o serviço.'; end if;
  select * into strict item from public.contract_items where id=p_item and contract_id=agreement.id and organization_id=org and status='active' for update;
  select * into activation from public.contracted_service_activations where contract_item_id=item.id;
  if found then
    select id into strict execution from public.service_execution_instances where activation_id=activation.id;
    select id into implementation from public.implementations where activation_id=activation.id;
    return jsonb_build_object('execution_id',execution,'implementation_id',implementation,'environment_id',activation.environment_id,'reused',true);
  end if;
  if exists(select 1 from public.service_execution_instances where organization_id=org and contract_item_id=item.id)
     or exists(select 1 from public.implementations where organization_id=org and contract_item_id=item.id) then
    raise check_violation using message='Este serviço possui execução legada. Reconcilie o vínculo antes de ativá-lo no ambiente dedicado.';
  end if;
  select * into link from public.customer_environments where customer_id=agreement.customer_id and organization_id=org;
  if not found then raise check_violation using message='Cliente sem ambiente dedicado. Regularize o CNPJ e o vínculo antes de ativar.'; end if;
  if not exists(select 1 from public.organizations o join public.organization_members m on m.organization_id=o.id
                where o.id=link.environment_id and o.status='active' and m.user_id=link.administrator_id and m.status='active')
  then raise check_violation using message='O ambiente ou seu responsável está inativo.'; end if;

  select * into strict service from public.services where id=item.service_id and organization_id=org and status='active';
  select * into strict source_model from public.service_execution_models where organization_id=org and code=item.execution_model_code and status='active';
  if item.execution_model_code='IMPLANTACAO_ISO' or service.standard_id is not null then
    select v.* into source_version from public.service_standard_links l
    join public.standard_versions v on v.id=l.standard_version_id and v.standard_id=l.standard_id and v.organization_id=l.organization_id
    where l.organization_id=org and l.service_id=service.id and l.standard_id=service.standard_id and l.status='active' and v.status='active';
    if not found or jsonb_typeof(source_version.snapshot->'phases') is distinct from 'array'
       or source_version.snapshot->'phases'='[]'::jsonb then
      raise check_violation using message='Vincule uma versão publicada ao serviço ISO antes de ativá-lo.';
    end if;
  end if;

  local_customer:=public.get_operational_customer(link.environment_id,actor);
  insert into public.service_execution_models(organization_id,code,name,description,version,definition,created_by,updated_by)
  values(link.environment_id,source_model.code,source_model.name,source_model.description,source_model.version,source_model.definition,actor,actor)
  on conflict (organization_id,code) do nothing;
  select id into strict local_model from public.service_execution_models where organization_id=link.environment_id and code=source_model.code;
  insert into public.contracted_service_activations(organization_id,customer_id,contract_id,contract_item_id,service_id,environment_id,
    operational_customer_id,activated_by,source_version_id)
  values(org,agreement.customer_id,agreement.id,item.id,service.id,link.environment_id,local_customer,actor,source_version.id) returning * into activation;
  insert into public.service_execution_instances(organization_id,activation_id,customer_id,service_name,execution_model_id,execution_model_code,
    model_version,model_snapshot,responsible_user_id,created_by,updated_by)
  values(link.environment_id,activation.id,local_customer,service.name,local_model,source_model.code,
    source_model.version,jsonb_build_object('code',source_model.code,'name',source_model.name,'version',source_model.version,'definition',source_model.definition),
    link.administrator_id,actor,actor)
  returning id into execution;
  for stage in select value from jsonb_array_elements(coalesce(source_model.definition->'stages','[]')) loop
    for step in select value from jsonb_array_elements(coalesce(stage->'items','[]')) loop
      insert into public.service_execution_instance_items(organization_id,instance_id,stage_code,stage_name,item_code,item_type,title,required,sort_order,definition_snapshot,created_by,updated_by)
      values(link.environment_id,execution,stage->>'code',coalesce(stage->>'name',stage->>'code'),
        step->>'code',coalesce(step->>'type','task'),step->>'title',coalesce((step->>'required')::boolean,false),
        coalesce((stage->>'order')::int,0)*1000+coalesce((step->>'order')::int,0),step,actor,actor);
    end loop;
  end loop;
  insert into public.service_execution_instance_history(organization_id,instance_id,action,changed_by,snapshot)
  values(link.environment_id,execution,'created',actor,jsonb_build_object('model_version',source_model.version,'model_code',source_model.code));
  if source_version.id is not null then
    implementation:=public.create_dedicated_iso_implementation(activation,source_version,service.name,link.administrator_id,agreement.start_date,agreement.end_date);
  end if;
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
  values(actor,org,'contracted_service_activated',jsonb_build_object('activation_id',activation.id,'contract_id',agreement.id,'item_id',item.id,
    'environment_id',link.environment_id,'execution_id',execution,'implementation_id',implementation));
  return jsonb_build_object('execution_id',execution,'implementation_id',implementation,'environment_id',link.environment_id,'reused',false);
end $$;
revoke all on function public.activate_contracted_service(uuid,uuid) from public,anon;
grant execute on function public.activate_contracted_service(uuid,uuid) to authenticated;
-- Projeta apenas os papéis usados no snapshot, sem levar usuários da operação central.
create function public.project_contracted_iso_role(p_source uuid,p_org uuid,p_actor uuid) returns uuid
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare source_role public.standard_roles%rowtype; local_id uuid;
begin
  if p_source is null then return null; end if;
  select * into strict source_role from public.standard_roles where id=p_source;
  insert into public.standard_roles(organization_id,code,name,description,created_by,updated_by)
  values(p_org,source_role.code,source_role.name,source_role.description,p_actor,p_actor)
  on conflict(organization_id,code) do nothing;
  select id into strict local_id from public.standard_roles where organization_id=p_org and code=source_role.code and status='active';
  return local_id;
end $$;
revoke all on function public.project_contracted_iso_role(uuid,uuid,uuid) from public,anon,authenticated;

create function public.create_dedicated_iso_implementation(
  p_activation public.contracted_service_activations,
  v_version public.standard_versions,
  p_name text,p_responsible uuid,p_start_date date,p_due_date date
) returns uuid language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare
  v_org uuid:=p_activation.environment_id;
  p_standard_id uuid:=v_version.standard_id;
  v_impl public.implementations%rowtype;
  v_phase jsonb; v_clause jsonb; v_requirement jsonb; v_item_json jsonb; v_task jsonb; v_document jsonb;
  v_phase_id uuid; v_clause_id uuid; v_requirement_id uuid; v_item_id uuid; v_task_id uuid;
  v_role uuid; v_validator uuid; v_start timestamptz;
  v_snapshot jsonb:=v_version.snapshot;
begin
  insert into public.implementations(organization_id,activation_id,customer_id,source_standard_id,source_standard_scope,
    source_standard_version,name,responsible_user_id,start_date,due_date,created_by,updated_by,source_standard_snapshot)
  values(v_org,p_activation.id,p_activation.operational_customer_id,p_standard_id,v_version.standard_scope,
    v_version.version,p_name,p_responsible,p_start_date,p_due_date,auth.uid(),auth.uid(),v_snapshot)
  returning * into v_impl;
  for v_phase in select value from jsonb_array_elements(v_snapshot -> 'phases') loop
    insert into public.implementation_phases(implementation_id, organization_id, source_phase_id, name, description, sort_order)
    values(v_impl.id, v_org, nullif(v_phase ->> 'id','')::uuid, v_phase ->> 'name', v_phase ->> 'description', coalesce((v_phase ->> 'sort_order')::integer, 1))
    returning id into v_phase_id;
    for v_clause in select value from jsonb_array_elements(coalesce(v_phase -> 'clauses','[]'::jsonb)) loop
      insert into public.implementation_clauses(implementation_id, organization_id, phase_id, source_clause_id, code, title, description, sort_order)
      values(v_impl.id, v_org, v_phase_id, nullif(v_clause ->> 'id','')::uuid, v_clause ->> 'code', v_clause ->> 'title', v_clause ->> 'description', coalesce((v_clause ->> 'sort_order')::integer, 1))
      returning id into v_clause_id;
      for v_requirement in select value from jsonb_array_elements(coalesce(v_clause -> 'requirements','[]'::jsonb)) loop
        insert into public.implementation_requirements(implementation_id, organization_id, clause_id, source_requirement_id, code, title, description, sort_order)
        values(v_impl.id, v_org, v_clause_id, nullif(v_requirement ->> 'id','')::uuid, v_requirement ->> 'code', v_requirement ->> 'title', v_requirement ->> 'description', coalesce((v_requirement ->> 'sort_order')::integer, 1))
        returning id into v_requirement_id;
        for v_item_json in select value from jsonb_array_elements(coalesce(v_requirement -> 'items','[]'::jsonb)) loop
          v_role:=public.project_contracted_iso_role(nullif(v_item_json->>'default_responsible_role_id','')::uuid,v_org,auth.uid());
          v_validator:=public.project_contracted_iso_role(nullif(v_item_json->>'validator_role_id','')::uuid,v_org,auth.uid());
          insert into public.implementation_items(
            implementation_id, organization_id, requirement_id, source_item_id, code, title, description, sort_order,
            response_type, response_kind, is_required, instructions, interpretation_internal, acceptance_criteria,
            evidence_example, review_periodicity, validation_required, default_responsible_role_id, validator_role_id,
            default_weight, allows_external_link, checklist_schema, approval_required, evidence_required, expected_document,
            max_files, accepted_extensions
          ) values(
            v_impl.id, v_org, v_requirement_id, nullif(v_item_json ->> 'id','')::uuid, v_item_json ->> 'code', v_item_json ->> 'title', v_item_json ->> 'description', coalesce((v_item_json ->> 'sort_order')::integer, 1),
            coalesce(v_item_json ->> 'response_type','text_long'), coalesce(v_item_json ->> 'response_kind','text'), coalesce((v_item_json ->> 'is_required')::boolean,false), v_item_json ->> 'instructions', v_item_json ->> 'interpretation_internal', v_item_json ->> 'acceptance_criteria',
            v_item_json ->> 'evidence_example', coalesce(v_item_json ->> 'review_periodicity','none'), coalesce((v_item_json ->> 'validation_required')::boolean,false), v_role, v_validator,
            coalesce((v_item_json ->> 'default_weight')::numeric,1), coalesce((v_item_json ->> 'allows_external_link')::boolean,false), coalesce(v_item_json -> 'checklist_schema','[]'::jsonb), coalesce((v_item_json ->> 'approval_required')::boolean,false), coalesce((v_item_json ->> 'evidence_required')::boolean,false), v_item_json ->> 'expected_document',
            nullif(v_item_json ->> 'max_files','')::integer, case when jsonb_typeof(v_item_json -> 'accepted_extensions') = 'array' then array(select jsonb_array_elements_text(v_item_json -> 'accepted_extensions')) else null end
          ) returning id into v_item_id;
          for v_task in select value from jsonb_array_elements(coalesce(v_item_json -> 'tasks','[]'::jsonb)) loop
            insert into public.implementation_tasks(implementation_id, organization_id, item_id, source_task_id, title, description, responsible_user_id, due_date, is_required, instructions, evidence_required, priority, expected_document, created_by)
            values(v_impl.id, v_org, v_item_id, nullif(v_task ->> 'id','')::uuid, v_task ->> 'title', v_task ->> 'description', p_responsible, case when v_task ->> 'default_deadline_days' is null then null else coalesce(p_start_date,current_date)+(v_task ->> 'default_deadline_days')::integer end, coalesce((v_task ->> 'is_required')::boolean,false), v_task ->> 'instructions', coalesce((v_task ->> 'evidence_required')::boolean,false), coalesce(v_task ->> 'priority','normal'), v_task ->> 'expected_document', auth.uid()) returning id into v_task_id;
            if v_task->>'default_deadline_days' is not null and p_start_date is not null and exists (
              select 1 from public.gi_nodes n where n.id::text=v_item_json->>'gi_node' and n.kind='rite'
            ) then
              v_start:=((p_start_date+(v_task->>'default_deadline_days')::int)+time '09:00') at time zone 'America/Sao_Paulo';
              insert into public.calendar_events(organization_id,title,event_type,starts_at,ends_at,client_id,
                implementation_id,implementation_task_id,responsible_user_id,visibility_scope,client_visible,rite_type,created_by,updated_by)
              values(v_org,v_task->>'title','ritual',v_start,v_start+interval '30 minutes',v_impl.customer_id,
                v_impl.id,v_task_id,p_responsible,'internal',false,'meeting',auth.uid(),auth.uid());
            end if;
          end loop;
          for v_document in select value from jsonb_array_elements(coalesce(v_item_json -> 'documents','[]'::jsonb)) loop
            insert into public.implementation_documents(implementation_id, organization_id, item_id, source_document_id, title, description, responsible_user_id, due_date, is_required, instructions, max_files, accepted_extensions)
            values(v_impl.id, v_org, v_item_id, nullif(v_document ->> 'id','')::uuid, v_document ->> 'title', v_document ->> 'description', p_responsible, case when v_document ->> 'default_deadline_days' is null then null else coalesce(p_start_date,current_date)+(v_document ->> 'default_deadline_days')::integer end, coalesce((v_document ->> 'is_required')::boolean,true), v_document ->> 'instructions', nullif(v_document ->> 'max_files','')::integer, case when jsonb_typeof(v_document -> 'accepted_extensions') = 'array' then array(select jsonb_array_elements_text(v_document -> 'accepted_extensions')) else null end);
          end loop;
        end loop;
      end loop;
    end loop;
  end loop;

  insert into public.implementation_model_snapshots(implementation_id,organization_id,source_standard_id,source_standard_scope,source_standard_version,snapshot,created_by)
  values(v_impl.id,v_org,p_standard_id,v_version.standard_scope,v_version.version,v_snapshot,auth.uid())
  on conflict (implementation_id) do update set source_standard_version=excluded.source_standard_version,snapshot=excluded.snapshot;
  insert into public.iso_contract_workspaces(implementation_id,organization_id,storage_prefix,exit_criteria)
  select v_impl.id,v_org,v_org::text||'/implementations/'||v_impl.id::text||'/',
    coalesce(jsonb_agg(jsonb_build_object('phase',c.phase_id,'item',i.id,'criterion',i.acceptance_criteria)
      order by c.phase_id,i.sort_order,i.id) filter(where nullif(trim(i.acceptance_criteria),'') is not null),'[]')
  from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id
  join public.implementation_clauses c on c.id=r.clause_id
  where i.implementation_id=v_impl.id and i.organization_id=v_org and i.is_required;
  insert into public.implementation_assignments(implementation_id,organization_id,role_id,user_id,starts_at,created_by)
  select distinct v_impl.id,v_org,default_responsible_role_id,p_responsible,p_start_date,auth.uid()
  from public.implementation_items where implementation_id=v_impl.id and default_responsible_role_id is not null
  on conflict do nothing;
  perform public.refresh_iso_required_progress(v_impl.id,v_org);
  insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
  values(v_impl.id,v_org,'implementation',v_impl.id,'contract_iso_provisioned',jsonb_build_object('version',v_version.version),auth.uid());
  return v_impl.id;
end $$;
revoke all on function public.create_dedicated_iso_implementation(public.contracted_service_activations,public.standard_versions,text,uuid,date,date) from public,anon,authenticated;

-- Versões centrais não preenchem FKs locais. A ponte fixa o ID da versão e o snapshot.
-- Os gatilhos históricos não devem sobrepor o snapshot com registros centrais editáveis.
create or replace trigger implementations_capture_model_snapshot after insert on public.implementations
for each row when(new.activation_id is null) execute function public.capture_implementation_model_snapshot();

create or replace function public.copy_implementation_item_metadata()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if exists(select 1 from public.implementations where id=new.implementation_id and activation_id is not null) then return new; end if;
  update public.implementation_items i set response_type=s.response_type,is_required=s.is_required,instructions=s.instructions,
    evidence_required=s.evidence_required,expected_document=s.expected_document,max_files=s.max_files,accepted_extensions=s.accepted_extensions
  from public.standard_items s where i.id=new.id and s.id=new.source_item_id;
  return new;
end $$;

create or replace function public.enrich_implementation_item_requirement_config()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if exists(select 1 from public.implementations where id=new.implementation_id and activation_id is not null) then return new; end if;
  if new.source_item_id is not null then
    update public.implementation_items target
       set interpretation_internal = source.interpretation_internal,
           acceptance_criteria = source.acceptance_criteria,
           evidence_example = source.evidence_example,
           review_periodicity = source.review_periodicity,
           validation_required = source.validation_required,
           default_responsible_role_id = source.default_responsible_role_id,
           validator_role_id = source.validator_role_id,
           response_kind = coalesce(source.response_kind, case source.response_type when 'text_short' then 'text' when 'text_long' then 'text' when 'select' then 'selection' when 'approval' then 'confirmation' else source.response_type end),
           default_weight = source.default_weight,
           allows_external_link = source.allows_external_link,
           checklist_schema = source.checklist_schema,
           approval_required = source.approval_required
     where target.id = new.id and target.organization_id = new.organization_id;
  end if;
  return new;
end;
$$;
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
  if exists(select 1 from public.customer_environments e where e.customer_id=v_contract.customer_id and e.organization_id=new.organization_id) then
    if v_contract.status='active' then perform public.activate_contracted_service(v_contract.id,new.id); end if;
    return new;
  end if;
  if not exists(select 1 from public.legacy_operational_contracts_127 where contract_id=v_contract.id) then
    if v_contract.status='active' then
      raise check_violation using message='Regularize o CNPJ e vincule o ambiente do cliente antes de ativar o contrato.';
    end if;
    return new;
  end if;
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

create or replace function public.create_implementation_for_iso_contract_item()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_service public.services%rowtype; v_contract public.contracts%rowtype; v_standard_id uuid;
begin
  if new.status <> 'active' then return new; end if;
  select * into v_service from public.services where id=new.service_id and organization_id=new.organization_id and status='active';
  if not found or v_service.standard_id is null then return new; end if;
  select * into v_contract from public.contracts where id=new.contract_id and organization_id=new.organization_id and status <> 'archived';
  if not found then raise exception using errcode='P0002', message='Contrato do serviço não encontrado.'; end if;
  if exists(select 1 from public.customer_environments e where e.customer_id=v_contract.customer_id and e.organization_id=new.organization_id) then return new; end if;
  if not exists(select 1 from public.legacy_operational_contracts_127 where contract_id=v_contract.id) then return new; end if;
  v_standard_id := v_service.standard_id;
  perform public.create_implementation_from_standard_with_contract(v_contract.customer_id,null,v_standard_id,v_service.name || ' — ' || v_contract.contract_number,auth.uid(),v_contract.start_date,v_contract.end_date,v_contract.id,new.id);
  return new;
end;
$$;

create or replace function public.validate_implementation_contract_standard()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_service_standard_id uuid;
begin
  if new.contract_item_id is null then
    return new;
  end if;

  if not exists(select 1 from public.legacy_operational_contracts_127 where contract_id=new.contract_id)
    or exists(select 1 from public.customer_environments where customer_id=new.customer_id and organization_id=new.organization_id) then
    raise check_violation using message='Use a ativação do serviço para executar no ambiente dedicado.';
  end if;

  select s.standard_id into v_service_standard_id
  from public.contract_items ci
  join public.services s on s.id=ci.service_id and s.organization_id=ci.organization_id
  where ci.id=new.contract_item_id
    and ci.contract_id=new.contract_id
    and ci.organization_id=new.organization_id;

  if v_service_standard_id is null or new.source_standard_id is distinct from v_service_standard_id then
    raise exception using errcode='23514', message='A implantação deve usar a norma vinculada ao serviço contratado.';
  end if;

  return new;
end;
$$;

create or replace function public.finalize_guided_lead_conversion(p_lead_id uuid, p_customer_id uuid)
returns jsonb
language plpgsql security definer set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_customer public.customers%rowtype;
  v_lead public.leads%rowtype;
  v_contract_id uuid;
  v_item_id uuid;
  v_execution_id uuid;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Lead não encontrado.'; end if;
  select * into v_customer from public.customers where id=p_customer_id and organization_id=v_org and source_lead_id=p_lead_id for update;
  if not found then raise exception using errcode='P0002', message='Configuração do cliente não encontrada.'; end if;
  select c.id, ci.id into v_contract_id, v_item_id
    from public.contracts c join public.contract_items ci on ci.contract_id=c.id and ci.organization_id=c.organization_id
   where c.organization_id=v_org and c.customer_id=p_customer_id and c.status <> 'archived' and ci.status='active'
   order by c.created_at desc limit 1;
  if v_contract_id is null or v_item_id is null then raise exception using errcode='22023', message='Cadastre o contrato e o primeiro serviço antes de concluir a conversão.'; end if;
  select id into v_execution_id from public.service_execution_instances where organization_id=v_org and contract_item_id=v_item_id limit 1;
  if v_execution_id is null then
    select e.id into v_execution_id from public.contracted_service_activations a
    join public.service_execution_instances e on e.activation_id=a.id
    where a.organization_id=v_org and a.contract_id=v_contract_id and a.contract_item_id=v_item_id;
  end if;
  if v_execution_id is null then raise exception using errcode='22023', message='A execução operacional do serviço ainda não foi criada.'; end if;

  if v_customer.conversion_setup_status='complete' and v_lead.conversion_status='converted' then
    return jsonb_build_object('completed',true,'already_completed',true,'customer_id',p_customer_id,'environment',public.ensure_customer_environment(p_customer_id,auth.uid()),'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id);
  end if;
  update public.customers set conversion_setup_status='complete', updated_at=now() where id=p_customer_id and organization_id=v_org;
  update public.leads set conversion_status='converted', converted_at=coalesce(converted_at,now()), converted_by=coalesce(converted_by,auth.uid()), updated_by=auth.uid(), updated_at=now() where id=p_lead_id and organization_id=v_org;
  insert into public.audit_events(actor_user_id, organization_id, event_type, metadata_json)
    values (auth.uid(),v_org,'lead_conversion_completed',jsonb_build_object('lead_id',p_lead_id,'customer_id',p_customer_id,'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id));
  return jsonb_build_object('completed',true,'customer_id',p_customer_id,'environment',public.ensure_customer_environment(p_customer_id,auth.uid()),'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id);
end;
$$;

-- Um contrato pode nascer em rascunho. A transição para ativo roteia todos os itens.
create function public.activate_dedicated_contract_items() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare item_id uuid;
begin
  if not exists(select 1 from public.customer_environments e where e.customer_id=new.customer_id and e.organization_id=new.organization_id) then
    if not exists(select 1 from public.legacy_operational_contracts_127 where contract_id=new.id) then
      raise check_violation using message='Regularize o CNPJ e vincule o ambiente do cliente antes de ativar o contrato.';
    end if;
  else
    for item_id in select id from public.contract_items where contract_id=new.id and organization_id=new.organization_id and status='active' order by id loop
      perform public.activate_contracted_service(new.id,item_id);
    end loop;
  end if;
  return new;
end $$;
create trigger contract_activation_127 after update of status on public.contracts
for each row when(new.status='active' and old.status is distinct from new.status)
execute function public.activate_dedicated_contract_items();

-- A edição antiga substitui itens e poderia criar uma segunda execução. Depois
-- da ativação, mudanças comerciais precisam entrar como aditivo separado.
create function public.guard_activated_contract_item() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if exists(select 1 from public.contracted_service_activations where contract_item_id=old.id)
    and (new.status,new.service_id,new.contract_id,new.organization_id,new.quantity,new.final_unit_price,new.line_total)
      is distinct from (old.status,old.service_id,old.contract_id,old.organization_id,old.quantity,old.final_unit_price,old.line_total) then
    raise check_violation using message='Serviço ativado: preserve o item original e registre a mudança como aditivo.';
  end if;
  return new;
end $$;
create trigger contract_item_activation_guard before update on public.contract_items
for each row execute function public.guard_activated_contract_item();

-- O único modo de ler a origem comercial é a partir da organização central.
create function public.get_contracted_service_activations(p_contract uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); result jsonb;
begin
  if auth.uid() is null or org is null or public.has_dedicated_customer_environment(org)
     or not public.has_org_role(org,array['admin','manager','commercial','finance']) then
    raise insufficient_privilege;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('itemId',a.contract_item_id,'environmentId',a.environment_id,
    'environmentName',o.name,'serviceName',e.service_name,'executionId',e.id,'implementationId',i.id,
    'status',coalesce(i.status,e.status),'progress',coalesce(i.progress,e.progress)) order by a.activated_at,a.id),'[]')
  into result from public.contracted_service_activations a
  join public.organizations o on o.id=a.environment_id
  join public.service_execution_instances e on e.activation_id=a.id
  left join public.implementations i on i.activation_id=a.id
  where a.organization_id=org and a.contract_id=p_contract;
  return result;
end $$;
revoke all on function public.get_contracted_service_activations(uuid) from public,anon;
grant execute on function public.get_contracted_service_activations(uuid) to authenticated;

create function public.has_dedicated_customer_environment(p_org uuid) returns boolean
language sql stable security definer set search_path=pg_catalog,public,pg_temp as $$
  select exists(select 1 from public.customer_environments e where e.environment_id=p_org)
$$;
revoke all on function public.has_dedicated_customer_environment(uuid) from public,anon;
grant execute on function public.has_dedicated_customer_environment(uuid) to authenticated;

-- Um tenant dedicado não pode recriar o CRM, contratos ou financeiro central.
do $$
declare relation text;
begin
  foreach relation in array array['leads','contracts','contract_items','contract_change_history',
    'measurement_competencies','measurement_entries','measurement_adjustments','measurement_history',
    'measurement_bulletins','measurement_bulletin_deliveries']
  loop
    execute format('create policy commercial_operation_boundary_127 on public.%I as restrictive for all to authenticated
      using (not public.has_dedicated_customer_environment(organization_id))
      with check (not public.has_dedicated_customer_environment(organization_id))',relation);
  end loop;
end $$;

create function public.guard_dedicated_commercial_write() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if public.has_dedicated_customer_environment(new.organization_id) then
    raise insufficient_privilege using message='Operação comercial restrita à organização central.';
  end if;
  return new;
end $$;
create trigger contract_commercial_boundary_127 before insert or update of organization_id on public.contracts
for each row execute function public.guard_dedicated_commercial_write();
create trigger lead_commercial_boundary_127 before insert or update of organization_id on public.leads
for each row execute function public.guard_dedicated_commercial_write();
-- O Portal recebe progresso a partir dos itens vigentes da jornada, sem ler o contrato.
create function public.update_service_instance_progress_127() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare instance_key uuid:=coalesce(new.instance_id,old.instance_id); scope_key uuid:=coalesce(new.organization_id,old.organization_id);
begin
  update public.service_execution_instances e set progress=(
    select coalesce(round(100.0*count(*) filter(where i.status in ('approved','completed'))/nullif(count(*),0)),0)
    from public.service_execution_instance_items i where i.instance_id=instance_key and i.organization_id=scope_key and i.status<>'archived'
  ) where e.id=instance_key and e.organization_id=scope_key and e.activation_id is not null;
  return coalesce(new,old);
end $$;
create trigger service_instance_progress_127 after insert or update of status or delete on public.service_execution_instance_items
for each row execute function public.update_service_instance_progress_127();
create policy service_execution_history_insert_127 on public.service_execution_instance_history
for insert to authenticated with check (organization_id=public.active_org_id() and changed_by=auth.uid()
  and public.has_org_role(organization_id,array['admin','manager','consultant','operational']));

-- Diagnóstico somente de leitura usado no cadastro central. Não executa backfill.
create function public.customer_environment_readiness(p_customer uuid) returns text
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); account public.customers%rowtype;
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin','manager','commercial','viewer','finance']) then
    raise insufficient_privilege;
  end if;
  select * into strict account from public.customers where id=p_customer and organization_id=org;
  if public.has_dedicated_customer_environment(org) then return null; end if;
  if exists(select 1 from public.customer_environments where customer_id=account.id and organization_id=org) then return 'linked'; end if;
  if not public.valid_customer_cnpj(account.tax_id) then return 'invalid_cnpj'; end if;
  return 'reconciliation_pending';
end $$;
revoke all on function public.customer_environment_readiness(uuid) from public,anon;
grant execute on function public.customer_environment_readiness(uuid) to authenticated;
