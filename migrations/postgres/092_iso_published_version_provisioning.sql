-- Provisionamento transacional da implantação ISO a partir da versão publicada.
-- Aditiva e não destrutiva: não altera nem remove implantações existentes.

create index if not exists service_standard_links_active_version_idx
  on public.service_standard_links(organization_id, service_id, standard_id, standard_version_id)
  where status = 'active';

create or replace function public.create_implementation_from_published_version(
  p_customer_id uuid,
  p_project_id uuid,
  p_standard_id uuid,
  p_standard_version_id uuid,
  p_name text,
  p_responsible_user_id uuid,
  p_start_date date,
  p_due_date date,
  p_contract_id uuid,
  p_contract_item_id uuid
) returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_contract public.contracts%rowtype;
  v_item public.contract_items%rowtype;
  v_version public.standard_versions%rowtype;
  v_impl public.implementations%rowtype;
  v_phase jsonb;
  v_clause jsonb;
  v_requirement jsonb;
  v_item_json jsonb;
  v_task jsonb;
  v_document jsonb;
  v_phase_id uuid;
  v_clause_id uuid;
  v_requirement_id uuid;
  v_item_id uuid;
  v_responsible uuid;
  v_snapshot jsonb;
begin
  if auth.uid() is null or v_org is null
     or not public.has_org_role(v_org, array['admin','manager','operational']) then
    raise exception using errcode = '42501', message = 'Permissão insuficiente.';
  end if;

  select * into v_contract
    from public.contracts
   where id = p_contract_id and organization_id = v_org
     and customer_id = p_customer_id and status <> 'archived';
  if not found then
    raise exception using errcode = 'P0002', message = 'Contrato não pertence ao cliente ou está arquivado.';
  end if;

  select * into v_item
    from public.contract_items
   where id = p_contract_item_id and contract_id = p_contract_id
     and organization_id = v_org and status = 'active';
  if not found then
    raise exception using errcode = 'P0002', message = 'Serviço contratado não pertence ao contrato ou está inativo.';
  end if;

  if exists (
    select 1 from public.implementations
     where organization_id = v_org and contract_id = p_contract_id
       and contract_item_id = p_contract_item_id and status <> 'cancelled'
  ) then
    select * into v_impl from public.implementations
     where organization_id = v_org and contract_id = p_contract_id
       and contract_item_id = p_contract_item_id and status <> 'cancelled'
     order by created_at asc limit 1;
    return v_impl;
  end if;

  if not exists (
    select 1 from public.services s
     where s.id = v_item.service_id and s.organization_id = v_org
       and s.status = 'active' and s.standard_id = p_standard_id
  ) then
    raise exception using errcode = '23514', message = 'O serviço contratado não está vinculado à norma informada.';
  end if;

  if not exists (
    select 1 from public.service_standard_links l
     where l.organization_id = v_org and l.service_id = v_item.service_id
       and l.standard_id = p_standard_id and l.standard_version_id = p_standard_version_id
       and l.status = 'active'
  ) then
    raise exception using errcode = '23514', message = 'O serviço ISO precisa ter uma versão da norma publicada vinculada.';
  end if;

  select * into v_version from public.standard_versions
   where id = p_standard_version_id and standard_id = p_standard_id
     and standard_scope = 'tenant' and organization_id = v_org
     and status = 'active';
  if not found or jsonb_typeof(v_version.snapshot) <> 'object'
     or jsonb_typeof(v_version.snapshot -> 'phases') <> 'array' then
    raise exception using errcode = 'P0002', message = 'Versão publicada da norma não possui snapshot válido.';
  end if;

  if not exists (select 1 from public.customers where id = p_customer_id and organization_id = v_org and status <> 'archived') then
    raise exception using errcode = 'P0002', message = 'Cliente não encontrado.';
  end if;
  if p_project_id is not null and not exists (
    select 1 from public.projects where id = p_project_id and organization_id = v_org
      and client_id = p_customer_id and status <> 'archived'
  ) then
    raise exception using errcode = 'P0002', message = 'Projeto não encontrado para o cliente.';
  end if;
  if not exists (select 1 from public.organization_members where organization_id = v_org and user_id = p_responsible_user_id and status = 'active') then
    raise exception using errcode = '22023', message = 'Responsável inválido.';
  end if;

  insert into public.implementations (
    organization_id, customer_id, project_id, source_standard_id, source_standard_scope,
    source_standard_version, source_standard_version_id, name, responsible_user_id,
    start_date, due_date, contract_id, contract_item_id, created_by, updated_by
  ) values (
    v_org, p_customer_id, p_project_id, p_standard_id, v_version.standard_scope,
    v_version.version, v_version.id, trim(p_name), p_responsible_user_id,
    p_start_date, p_due_date, p_contract_id, p_contract_item_id, auth.uid(), auth.uid()
  ) returning * into v_impl;

  v_snapshot := v_version.snapshot;

  -- O snapshot é hierárquico e contém somente a estrutura publicada.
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
          insert into public.implementation_items(
            implementation_id, organization_id, requirement_id, source_item_id, code, title, description, sort_order,
            response_type, response_kind, is_required, instructions, interpretation_internal, acceptance_criteria,
            evidence_example, review_periodicity, validation_required, default_responsible_role_id, validator_role_id,
            default_weight, allows_external_link, checklist_schema, approval_required, evidence_required, expected_document,
            max_files, accepted_extensions
          ) values(
            v_impl.id, v_org, v_requirement_id, nullif(v_item_json ->> 'id','')::uuid, v_item_json ->> 'code', v_item_json ->> 'title', v_item_json ->> 'description', coalesce((v_item_json ->> 'sort_order')::integer, 1),
            coalesce(v_item_json ->> 'response_type','text_long'), coalesce(v_item_json ->> 'response_kind','text'), coalesce((v_item_json ->> 'is_required')::boolean,false), v_item_json ->> 'instructions', v_item_json ->> 'interpretation_internal', v_item_json ->> 'acceptance_criteria',
            v_item_json ->> 'evidence_example', coalesce(v_item_json ->> 'review_periodicity','none'), coalesce((v_item_json ->> 'validation_required')::boolean,false), nullif(v_item_json ->> 'default_responsible_role_id','')::uuid, nullif(v_item_json ->> 'validator_role_id','')::uuid,
            coalesce((v_item_json ->> 'default_weight')::numeric,1), coalesce((v_item_json ->> 'allows_external_link')::boolean,false), coalesce(v_item_json -> 'checklist_schema','[]'::jsonb), coalesce((v_item_json ->> 'approval_required')::boolean,false), coalesce((v_item_json ->> 'evidence_required')::boolean,false), v_item_json ->> 'expected_document',
            nullif(v_item_json ->> 'max_files','')::integer, case when jsonb_typeof(v_item_json -> 'accepted_extensions') = 'array' then array(select jsonb_array_elements_text(v_item_json -> 'accepted_extensions')) else null end
          ) returning id into v_item_id;
          for v_task in select value from jsonb_array_elements(coalesce(v_item_json -> 'tasks','[]'::jsonb)) loop
            v_responsible := nullif(v_task ->> 'default_responsible_user_id','')::uuid;
            if v_responsible is not null and not exists(select 1 from public.organization_members where organization_id=v_org and user_id=v_responsible and status='active') then v_responsible := null; end if;
            insert into public.implementation_tasks(implementation_id, organization_id, item_id, source_task_id, title, description, responsible_user_id, due_date, is_required, instructions, evidence_required, priority, expected_document, created_by)
            values(v_impl.id, v_org, v_item_id, nullif(v_task ->> 'id','')::uuid, v_task ->> 'title', v_task ->> 'description', v_responsible, case when v_task ->> 'default_deadline_days' is null then null else coalesce(p_start_date,current_date)+(v_task ->> 'default_deadline_days')::integer end, coalesce((v_task ->> 'is_required')::boolean,false), v_task ->> 'instructions', coalesce((v_task ->> 'evidence_required')::boolean,false), coalesce(v_task ->> 'priority','normal'), v_task ->> 'expected_document', auth.uid());
          end loop;
          for v_document in select value from jsonb_array_elements(coalesce(v_item_json -> 'documents','[]'::jsonb)) loop
            v_responsible := nullif(v_document ->> 'default_responsible_user_id','')::uuid;
            if v_responsible is not null and not exists(select 1 from public.organization_members where organization_id=v_org and user_id=v_responsible and status='active') then v_responsible := null; end if;
            insert into public.implementation_documents(implementation_id, organization_id, item_id, source_document_id, title, description, responsible_user_id, due_date, is_required, instructions, max_files, accepted_extensions)
            values(v_impl.id, v_org, v_item_id, nullif(v_document ->> 'id','')::uuid, v_document ->> 'title', v_document ->> 'description', v_responsible, case when v_document ->> 'default_deadline_days' is null then null else coalesce(p_start_date,current_date)+(v_document ->> 'default_deadline_days')::integer end, coalesce((v_document ->> 'is_required')::boolean,true), v_document ->> 'instructions', nullif(v_document ->> 'max_files','')::integer, case when jsonb_typeof(v_document -> 'accepted_extensions') = 'array' then array(select jsonb_array_elements_text(v_document -> 'accepted_extensions')) else null end);
          end loop;
        end loop;
      end loop;
    end loop;
  end loop;

  -- Sobrescreve o snapshot criado pelo trigger legado com a versão contratada.
  update public.implementations set source_standard_snapshot = v_snapshot where id = v_impl.id and organization_id = v_org;
  insert into public.implementation_model_snapshots(implementation_id, organization_id, source_standard_id, source_standard_scope, source_standard_version, snapshot, created_by)
  values(v_impl.id, v_org, p_standard_id, v_version.standard_scope, v_version.version, v_snapshot, auth.uid())
  on conflict (implementation_id) do update set source_standard_version = excluded.source_standard_version, snapshot = excluded.snapshot;
  perform public.recalculate_implementation_progress(v_impl.id);
  select * into v_impl from public.implementations where id=v_impl.id and organization_id=v_org;
  return v_impl;
end;
$$;

revoke all on function public.create_implementation_from_published_version(uuid,uuid,uuid,uuid,text,uuid,date,date,uuid,uuid) from public;
grant execute on function public.create_implementation_from_published_version(uuid,uuid,uuid,uuid,text,uuid,date,date,uuid,uuid) to authenticated;

create or replace function public.create_implementation_from_standard_with_contract(
  p_customer_id uuid, p_project_id uuid, p_standard_id uuid, p_name text, p_responsible_user_id uuid,
  p_start_date date, p_due_date date, p_contract_id uuid, p_contract_item_id uuid default null
) returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_item public.contract_items%rowtype; v_link public.service_standard_links%rowtype;
begin
  if v_org is null then raise exception using errcode='42501', message='Organização ativa necessária.'; end if;
  if p_contract_item_id is null then raise exception using errcode='23514', message='Serviço contratado é obrigatório para provisionar uma implantação ISO.'; end if;
  select * into v_item from public.contract_items where id=p_contract_item_id and contract_id=p_contract_id and organization_id=v_org and status='active';
  if not found then raise exception using errcode='P0002', message='Serviço contratado não encontrado.'; end if;
  select l.* into v_link from public.service_standard_links l join public.services s on s.id=l.service_id and s.organization_id=l.organization_id
   where l.organization_id=v_org and l.service_id=v_item.service_id and l.standard_id=p_standard_id and l.status='active' and s.standard_id=p_standard_id
   order by l.created_at desc limit 1;
  if not found or v_link.standard_version_id is null then raise exception using errcode='23514', message='O serviço ISO não possui versão publicada vinculada.'; end if;
  return public.create_implementation_from_published_version(p_customer_id,p_project_id,p_standard_id,v_link.standard_version_id,p_name,p_responsible_user_id,p_start_date,p_due_date,p_contract_id,p_contract_item_id);
end;
$$;

revoke all on function public.create_implementation_from_standard_with_contract(uuid,uuid,uuid,text,uuid,date,date,uuid,uuid) from public;
grant execute on function public.create_implementation_from_standard_with_contract(uuid,uuid,uuid,text,uuid,date,date,uuid,uuid) to authenticated;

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
  v_standard_id := v_service.standard_id;
  perform public.create_implementation_from_standard_with_contract(v_contract.customer_id,null,v_standard_id,v_service.name || ' — ' || v_contract.contract_number,auth.uid(),v_contract.start_date,v_contract.end_date,v_contract.id,new.id);
  return new;
end;
$$;

comment on function public.create_implementation_from_published_version(uuid,uuid,uuid,uuid,text,uuid,date,date,uuid,uuid)
is 'Cria uma implantação ISO idempotente copiando exclusivamente o snapshot da versão publicada vinculada ao serviço contratado.';
