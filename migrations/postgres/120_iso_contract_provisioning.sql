-- Complete new contract implementations from immutable source records.
create table public.iso_contract_workspaces (
  implementation_id uuid primary key,
  organization_id uuid not null,
  storage_prefix text not null unique,
  exit_criteria jsonb not null check (jsonb_typeof(exit_criteria)='array'),
  created_at timestamptz not null default now(),
  foreign key (implementation_id,organization_id) references public.implementations(id,organization_id)
);
alter table public.iso_contract_workspaces enable row level security;
revoke all on public.iso_contract_workspaces from public,anon,authenticated;
grant select on public.iso_contract_workspaces to authenticated;
create policy iso_workspace_read on public.iso_contract_workspaces for select to authenticated using (
  exists(select 1 from public.implementations i where i.id=iso_contract_workspaces.implementation_id
    and i.organization_id=iso_contract_workspaces.organization_id
    and public.integral_client_scope(i.organization_id,i.customer_id,i.project_id))
);

create function public.complete_contract_iso_provisioning(p_implementation uuid,p_org uuid)
returns void language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare imp public.implementations%rowtype;
declare item record;
declare starts timestamptz;
declare service_ref uuid;
begin
  select * into strict imp from public.implementations
    where id=p_implementation and organization_id=p_org and contract_item_id is not null;
  select service_id into strict service_ref from public.contract_items where id=imp.contract_item_id and organization_id=p_org;
  insert into public.iso_contract_workspaces(implementation_id,organization_id,storage_prefix,exit_criteria)
  select imp.id,p_org,p_org::text||'/implementations/'||imp.id::text||'/',
    coalesce(jsonb_agg(jsonb_build_object('phase',c.phase_id,'item',i.id,'criterion',i.acceptance_criteria)
      order by c.phase_id,i.sort_order,i.id) filter(where nullif(trim(i.acceptance_criteria),'') is not null),'[]'::jsonb)
  from public.implementation_items i
  join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id
  join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id
  where i.implementation_id=imp.id and i.organization_id=p_org and i.is_required
  on conflict(implementation_id) do nothing;
  if not found then return;end if;

  for item in
    select i.id,i.title,i.instructions,i.default_responsible_role_id role_id,
      n.kind,n.deadline,t.id as task_id,
      coalesce(t.responsible_user_id,imp.responsible_user_id) as owner
    from public.implementation_items i
    join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id
    join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id
    left join lateral (
      select it.id,it.responsible_user_id from public.implementation_tasks it
      where it.implementation_id=imp.id and it.organization_id=p_org and it.item_id=i.id order by it.id limit 1
    ) t on true
    left join lateral (
      select snapshot_item.value->>'gi_node' as gi_node
      from jsonb_path_query(imp.source_standard_snapshot,'$.phases[*].clauses[*].requirements[*].items[*]') snapshot_item(value)
      where snapshot_item.value->>'id'=i.source_item_id::text
    ) source on true
    left join public.gi_adoptions adoption on adoption.standard_id=imp.source_standard_id and adoption.organization_id=p_org
    left join public.gi_nodes n on n.edition=adoption.edition and n.id::text=source.gi_node
    where i.implementation_id=imp.id and i.organization_id=p_org
  loop
    update public.implementation_tasks set responsible_user_id=item.owner
      where implementation_id=imp.id and organization_id=p_org and item_id=item.id and responsible_user_id is null;
    update public.implementation_documents set responsible_user_id=item.owner
      where implementation_id=imp.id and organization_id=p_org and item_id=item.id and responsible_user_id is null;
    if item.role_id is not null then
      insert into public.implementation_assignments(implementation_id,organization_id,role_id,user_id,starts_at,created_by)
      values(imp.id,p_org,item.role_id,item.owner,imp.start_date,auth.uid()) on conflict do nothing;
    end if;
    if item.kind='rite' and item.deadline is not null and imp.start_date is not null then
      -- Proposed slot. The assigned owner confirms the meeting in Agenda.
      starts:=((imp.start_date+item.deadline)+time '09:00') at time zone 'America/Sao_Paulo';
      insert into public.calendar_events(organization_id,title,event_type,starts_at,ends_at,
        client_id,contract_id,service_id,project_id,implementation_id,implementation_task_id,
        responsible_user_id,notes,visibility_scope,client_visible,rite_type,created_by,updated_by)
      values(p_org,item.title,'ritual',starts,starts+interval '30 minutes',
        imp.customer_id,imp.contract_id,service_ref,imp.project_id,imp.id,item.task_id,
        item.owner,item.instructions,'internal',false,'meeting',auth.uid(),auth.uid());
    end if;
  end loop;
  insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
  values(imp.id,p_org,'implementation',imp.id,'contract_iso_provisioned',
    jsonb_build_object('version',imp.source_standard_version_id,'contract_item',imp.contract_item_id),auth.uid());
end $$;
revoke all on function public.complete_contract_iso_provisioning(uuid,uuid) from public,anon,authenticated;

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

  perform pg_advisory_xact_lock(hashtextextended(v_org::text || p_contract_item_id::text, 0));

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
     or jsonb_typeof(v_version.snapshot -> 'phases') is distinct from 'array'
     or jsonb_array_length(v_version.snapshot -> 'phases')=0 then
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
  perform public.complete_contract_iso_provisioning(v_impl.id,v_org);
  select * into v_impl from public.implementations where id=v_impl.id and organization_id=v_org;
  return v_impl;
end;
$$;


