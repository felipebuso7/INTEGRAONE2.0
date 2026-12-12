-- Integridade semântica dos vínculos entre GED, Agenda, projetos e implantação.
-- Aditiva e não destrutiva: impede novos vínculos incompatíveis e preserva dados.

create or replace function public.validate_document_context_links()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_contract_customer uuid;
  v_project_customer uuid;
  v_project_contract uuid;
  v_task_project uuid;
  v_impl_customer uuid;
  v_impl_project uuid;
  v_impl_contract uuid;
begin
  if new.contract_id is not null then
    select customer_id into v_contract_customer from public.contracts
     where id=new.contract_id and organization_id=new.organization_id and status <> 'archived';
    if not found then raise exception using errcode='23503', message='Contrato inválido para a organização ativa.'; end if;
    if new.customer_id is not null and new.customer_id is distinct from v_contract_customer then
      raise exception using errcode='23514', message='Cliente e contrato não pertencem ao mesmo vínculo.';
    end if;
  end if;

  if new.project_id is not null then
    select client_id, contract_id into v_project_customer, v_project_contract from public.projects
     where id=new.project_id and organization_id=new.organization_id and status <> 'archived';
    if not found then raise exception using errcode='23503', message='Projeto inválido para a organização ativa.'; end if;
    if new.customer_id is not null and new.customer_id is distinct from v_project_customer then
      raise exception using errcode='23514', message='Cliente e projeto não pertencem ao mesmo vínculo.';
    end if;
    if new.contract_id is not null and v_project_contract is not null and new.contract_id is distinct from v_project_contract then
      raise exception using errcode='23514', message='Projeto e contrato não pertencem ao mesmo vínculo.';
    end if;
  end if;

  if new.project_task_id is not null then
    select project_id into v_task_project from public.project_tasks
     where id=new.project_task_id and organization_id=new.organization_id;
    if not found then raise exception using errcode='23503', message='Tarefa de projeto inválida para a organização ativa.'; end if;
    if new.project_id is not null and v_task_project is distinct from new.project_id then
      raise exception using errcode='23514', message='A tarefa do documento precisa pertencer ao projeto selecionado.';
    end if;
  end if;

  if new.implementation_task_id is not null then
    select i.customer_id, i.project_id, i.contract_id
      into v_impl_customer, v_impl_project, v_impl_contract
      from public.implementation_tasks t
      join public.implementations i on i.id=t.implementation_id and i.organization_id=t.organization_id
     where t.id=new.implementation_task_id and t.organization_id=new.organization_id;
    if not found then raise exception using errcode='23503', message='Tarefa de implantação inválida para a organização ativa.'; end if;
    if new.customer_id is not null and v_impl_customer is distinct from new.customer_id then
      raise exception using errcode='23514', message='Documento e implantação não pertencem ao mesmo cliente.';
    end if;
    if new.project_id is not null and v_impl_project is not null and v_impl_project is distinct from new.project_id then
      raise exception using errcode='23514', message='Documento e implantação não pertencem ao mesmo projeto.';
    end if;
    if new.contract_id is not null and v_impl_contract is not null and v_impl_contract is distinct from new.contract_id then
      raise exception using errcode='23514', message='Documento e implantação não pertencem ao mesmo contrato.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists documents_context_links_guard on public.documents;
create trigger documents_context_links_guard
before insert or update of customer_id, contract_id, project_id, project_task_id, implementation_task_id, organization_id
on public.documents for each row execute function public.validate_document_context_links();

create or replace function public.validate_calendar_event_context_links()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_contract_customer uuid;
  v_project_customer uuid;
  v_project_contract uuid;
  v_contract_service uuid;
  v_impl_customer uuid;
  v_impl_project uuid;
  v_impl_contract uuid;
begin
  if new.lead_id is not null and not exists (select 1 from public.leads where id=new.lead_id and organization_id=new.organization_id and status <> 'archived') then
    raise exception using errcode='23503', message='Lead inválido para a organização ativa.';
  end if;
  if new.implementation_id is not null then
    select customer_id, project_id, contract_id into v_impl_customer, v_impl_project, v_impl_contract
      from public.implementations where id=new.implementation_id and organization_id=new.organization_id and status <> 'cancelled';
    if not found then raise exception using errcode='23503', message='Implantação inválida para a organização ativa.'; end if;
    if new.client_id is not null and new.client_id is distinct from v_impl_customer then raise exception using errcode='23514', message='Implantação e cliente precisam pertencer ao mesmo vínculo.'; end if;
    if new.project_id is not null and v_impl_project is not null and new.project_id is distinct from v_impl_project then raise exception using errcode='23514', message='Implantação e projeto precisam pertencer ao mesmo vínculo.'; end if;
    if new.contract_id is not null and v_impl_contract is not null and new.contract_id is distinct from v_impl_contract then raise exception using errcode='23514', message='Implantação e contrato precisam pertencer ao mesmo vínculo.'; end if;
  end if;
  if new.training_id is not null and not exists (select 1 from public.trainings where id=new.training_id and organization_id=new.organization_id and status <> 'cancelled') then
    raise exception using errcode='23503', message='Treinamento inválido para a organização ativa.';
  end if;
  if new.allocation_id is not null and not exists (select 1 from public.professional_allocations where id=new.allocation_id and organization_id=new.organization_id and status <> 'cancelled') then
    raise exception using errcode='23503', message='Alocação inválida para a organização ativa.';
  end if;
  if new.training_id is not null and new.client_id is not null and not exists (select 1 from public.trainings where id=new.training_id and organization_id=new.organization_id and customer_id=new.client_id) then
    raise exception using errcode='23514', message='Treinamento e cliente precisam pertencer ao mesmo vínculo.';
  end if;
  if new.allocation_id is not null and new.client_id is not null and not exists (select 1 from public.professional_allocations where id=new.allocation_id and organization_id=new.organization_id and customer_id=new.client_id) then
    raise exception using errcode='23514', message='Alocação e cliente precisam pertencer ao mesmo vínculo.';
  end if;
  if new.contract_id is not null then
    select customer_id into v_contract_customer from public.contracts where id=new.contract_id and organization_id=new.organization_id and status <> 'archived';
    if not found then raise exception using errcode='23503', message='Contrato inválido para a organização ativa.'; end if;
    if new.client_id is not null and new.client_id is distinct from v_contract_customer then raise exception using errcode='23514', message='Contrato e cliente precisam pertencer ao mesmo vínculo.'; end if;
  end if;
  if new.project_id is not null then
    select client_id, contract_id into v_project_customer, v_project_contract from public.projects where id=new.project_id and organization_id=new.organization_id and status <> 'archived';
    if not found then raise exception using errcode='23503', message='Projeto inválido para a organização ativa.'; end if;
    if new.client_id is not null and new.client_id is distinct from v_project_customer then raise exception using errcode='23514', message='Projeto e cliente precisam pertencer ao mesmo vínculo.'; end if;
    if new.contract_id is not null and v_project_contract is not null and new.contract_id is distinct from v_project_contract then raise exception using errcode='23514', message='Projeto e contrato precisam pertencer ao mesmo vínculo.'; end if;
  end if;
  if new.service_id is not null and new.contract_id is not null and not exists (select 1 from public.contract_items ci where ci.contract_id=new.contract_id and ci.service_id=new.service_id and ci.organization_id=new.organization_id and ci.status='active') then
    raise exception using errcode='23514', message='O serviço precisa estar contratado no contrato selecionado.';
  end if;
  return new;
end;
$$;

drop trigger if exists calendar_events_context_links_guard on public.calendar_events;
create trigger calendar_events_context_links_guard
before insert or update of lead_id, implementation_id, training_id, allocation_id, client_id, contract_id, service_id, project_id, organization_id
on public.calendar_events for each row execute function public.validate_calendar_event_context_links();

