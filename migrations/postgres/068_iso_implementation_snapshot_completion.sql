-- Completa a cópia operacional da norma e cobre a ativação posterior do contrato.
-- Aditiva, sem DROP destrutivo e sem alterar implantações existentes.

create or replace function public.create_implementation_from_standard(
  p_customer_id uuid, p_project_id uuid, p_standard_id uuid, p_name text, p_responsible_user_id uuid,
  p_start_date date, p_due_date date
) returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_standard public.standards%rowtype;
  v_impl public.implementations%rowtype;
  v_phase public.standard_phases%rowtype;
  v_clause public.standard_clauses%rowtype;
  v_req public.standard_requirements%rowtype;
  v_item public.standard_items%rowtype;
  v_task public.standard_template_tasks%rowtype;
  v_doc public.standard_expected_documents%rowtype;
  v_phase_copy uuid;
  v_clause_copy uuid;
  v_req_copy uuid;
  v_item_copy uuid;
  v_responsible uuid;
  v_version_id uuid;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager','operational']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  if not exists (select 1 from public.customers where id=p_customer_id and organization_id=v_org and status <> 'archived') then
    raise exception using errcode='P0002', message='Cliente não encontrado.';
  end if;
  if p_project_id is not null and not exists (select 1 from public.projects where id=p_project_id and organization_id=v_org and client_id=p_customer_id and status <> 'archived') then
    raise exception using errcode='P0002', message='Projeto não encontrado para o cliente.';
  end if;
  if not exists (select 1 from public.organization_members where organization_id=v_org and user_id=p_responsible_user_id and status='active') then
    raise exception using errcode='22023', message='Responsável inválido.';
  end if;
  select * into v_standard from public.standards where id=p_standard_id and (scope='global' or (scope='tenant' and organization_id=v_org)) and status='active';
  if not found then raise exception using errcode='P0002', message='Norma não encontrada.'; end if;

  select id into v_version_id from public.standard_versions
    where standard_id=v_standard.id and standard_scope=v_standard.scope
      and organization_id is not distinct from v_standard.organization_id
      and version=v_standard.version and status <> 'archived'
    order by created_at desc limit 1;

  insert into public.implementations (
    organization_id, customer_id, project_id, source_standard_id, source_standard_scope,
    source_standard_version, source_standard_version_id, name, responsible_user_id,
    start_date, due_date, created_by, updated_by
  ) values (
    v_org, p_customer_id, p_project_id, v_standard.id, v_standard.scope,
    v_standard.version, v_version_id, trim(p_name), p_responsible_user_id,
    p_start_date, p_due_date, auth.uid(), auth.uid()
  ) returning * into v_impl;

  for v_phase in select * from public.standard_phases where standard_id=v_standard.id and standard_scope=v_standard.scope and organization_id is not distinct from v_standard.organization_id and status <> 'archived' order by sort_order loop
    insert into public.implementation_phases(implementation_id,organization_id,source_phase_id,name,description,sort_order)
      values(v_impl.id,v_org,v_phase.id,v_phase.name,v_phase.description,v_phase.sort_order) returning id into v_phase_copy;
    for v_clause in select * from public.standard_clauses where phase_id=v_phase.id and status <> 'archived' order by sort_order loop
      insert into public.implementation_clauses(implementation_id,organization_id,phase_id,source_clause_id,code,title,description,sort_order)
        values(v_impl.id,v_org,v_phase_copy,v_clause.id,v_clause.code,v_clause.title,v_clause.description,v_clause.sort_order) returning id into v_clause_copy;
      for v_req in select * from public.standard_requirements where clause_id=v_clause.id and status <> 'archived' order by sort_order loop
        insert into public.implementation_requirements(implementation_id,organization_id,clause_id,source_requirement_id,code,title,description,sort_order)
          values(v_impl.id,v_org,v_clause_copy,v_req.id,v_req.code,v_req.title,v_req.description,v_req.sort_order) returning id into v_req_copy;
        for v_item in select * from public.standard_items where requirement_id=v_req.id and status <> 'archived' order by sort_order loop
          insert into public.implementation_items(
            implementation_id,organization_id,requirement_id,source_item_id,code,title,description,sort_order,
            response_type,is_required,instructions,evidence_required,expected_document,max_files,accepted_extensions,
            depends_on_item_id
          ) values(
            v_impl.id,v_org,v_req_copy,v_item.id,v_item.code,v_item.title,v_item.description,v_item.sort_order,
            v_item.response_type,v_item.is_required,v_item.instructions,v_item.evidence_required,v_item.expected_document,
            v_item.max_files,v_item.accepted_extensions,null
          ) returning id into v_item_copy;
          for v_task in select * from public.standard_template_tasks where item_id=v_item.id and status <> 'archived' order by sort_order loop
            v_responsible := case when v_task.default_responsible_user_id is not null and exists(select 1 from public.organization_members where organization_id=v_org and user_id=v_task.default_responsible_user_id and status='active') then v_task.default_responsible_user_id else null end;
            insert into public.implementation_tasks(
              implementation_id,organization_id,item_id,source_task_id,title,description,responsible_user_id,due_date,
              is_required,instructions,evidence_required,priority,expected_document,created_by
            ) values(
              v_impl.id,v_org,v_item_copy,v_task.id,v_task.title,v_task.description,v_responsible,
              case when v_task.default_deadline_days is null then null else coalesce(p_start_date,current_date)+v_task.default_deadline_days end,
              v_task.is_required,v_task.instructions,v_task.evidence_required,v_task.priority,v_task.expected_document,auth.uid()
            );
          end loop;
          for v_doc in select * from public.standard_expected_documents where item_id=v_item.id and status <> 'archived' order by sort_order loop
            v_responsible := case when v_doc.default_responsible_user_id is not null and exists(select 1 from public.organization_members where organization_id=v_org and user_id=v_doc.default_responsible_user_id and status='active') then v_doc.default_responsible_user_id else null end;
            insert into public.implementation_documents(
              implementation_id,organization_id,item_id,source_document_id,title,description,responsible_user_id,due_date,
              is_required,instructions,max_files,accepted_extensions
            ) values(
              v_impl.id,v_org,v_item_copy,v_doc.id,v_doc.title,v_doc.description,v_responsible,
              case when v_doc.default_deadline_days is null then null else coalesce(p_start_date,current_date)+v_doc.default_deadline_days end,
              v_doc.is_required,v_doc.instructions,v_doc.max_files,v_doc.accepted_extensions
            );
          end loop;
        end loop;
      end loop;
    end loop;
  end loop;

  -- As dependências usam source_item_id para mapear o item do modelo à cópia.
  update public.implementation_items target
     set depends_on_item_id = dependency.id
    from public.implementation_items dependency, public.standard_items source
   where target.implementation_id=v_impl.id and target.organization_id=v_org
     and source.id=target.source_item_id
     and source.depends_on_item_id=dependency.source_item_id
     and dependency.implementation_id=v_impl.id and dependency.organization_id=v_org;

  return v_impl;
end;
$$;

revoke all on function public.create_implementation_from_standard(uuid,uuid,uuid,text,uuid,date,date) from public;
grant execute on function public.create_implementation_from_standard(uuid,uuid,uuid,text,uuid,date,date) to authenticated;

create or replace function public.create_implementation_for_iso_contract_item()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_service public.services%rowtype; v_contract public.contracts%rowtype; v_standard public.standards%rowtype;
begin
  if new.status <> 'active' then return new; end if;
  if exists (select 1 from public.implementations where organization_id=new.organization_id and contract_id=new.contract_id and contract_item_id=new.id and status <> 'cancelled') then return new; end if;
  select * into v_service from public.services where id=new.service_id and organization_id=new.organization_id and status='active';
  if not found or v_service.standard_id is null then return new; end if;
  select * into v_contract from public.contracts where id=new.contract_id and organization_id=new.organization_id and status <> 'archived';
  if not found then raise exception using errcode='P0002', message='Contrato do serviço não encontrado.'; end if;
  select * into v_standard from public.standards where id=v_service.standard_id and organization_id=new.organization_id and scope='tenant' and status='active';
  if not found then raise exception using errcode='P0002', message='Norma vinculada ao serviço não está ativa.'; end if;
  perform public.create_implementation_from_standard_with_contract(
    v_contract.customer_id, null, v_standard.id,
    v_service.name || ' — ' || v_contract.contract_number,
    auth.uid(), v_contract.start_date, v_contract.end_date,
    v_contract.id, new.id
  );
  return new;
end;
$$;

drop trigger if exists contract_items_auto_standard_implementation on public.contract_items;
create trigger contract_items_auto_standard_implementation
after insert or update of status on public.contract_items
for each row when (new.status = 'active')
execute function public.create_implementation_for_iso_contract_item();

