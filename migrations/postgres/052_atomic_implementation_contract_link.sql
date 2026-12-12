-- Criação atômica de implantação com vínculo contratual.
-- A função legada continua disponível para implantações sem contrato.

create or replace function public.create_implementation_from_standard_with_contract(
  p_customer_id uuid,
  p_project_id uuid,
  p_standard_id uuid,
  p_name text,
  p_responsible_user_id uuid,
  p_start_date date,
  p_due_date date,
  p_contract_id uuid,
  p_contract_item_id uuid default null
) returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_contract public.contracts%rowtype; v_item public.contract_items%rowtype; v_impl public.implementations%rowtype;
begin
  if v_org is null then raise exception using errcode='42501', message='Organização ativa necessária.'; end if;
  select * into v_contract from public.contracts where id=p_contract_id and organization_id=v_org and customer_id=p_customer_id and status <> 'archived';
  if not found then raise exception using errcode='P0002', message='Contrato não pertence ao cliente ou está arquivado.'; end if;
  if p_contract_item_id is not null then
    select * into v_item from public.contract_items where id=p_contract_item_id and organization_id=v_org and contract_id=p_contract_id and status='active';
    if not found then raise exception using errcode='P0002', message='Serviço contratado não pertence ao contrato ou está inativo.'; end if;
  end if;
  select * into v_impl from public.create_implementation_from_standard(p_customer_id,p_project_id,p_standard_id,p_name,p_responsible_user_id,p_start_date,p_due_date);
  update public.implementations
     set contract_id=p_contract_id, contract_item_id=p_contract_item_id, updated_at=now(), updated_by=auth.uid()
   where id=v_impl.id and organization_id=v_org
   returning * into v_impl;
  return v_impl;
end;
$$;

revoke all on function public.create_implementation_from_standard_with_contract(uuid,uuid,uuid,text,uuid,date,date,uuid,uuid) from public;
grant execute on function public.create_implementation_from_standard_with_contract(uuid,uuid,uuid,text,uuid,date,date,uuid,uuid) to authenticated;
