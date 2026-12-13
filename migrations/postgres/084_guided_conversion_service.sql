-- Primeiro serviço da conversão guiada.
-- Persiste o snapshot comercial escolhido e deixa os gatilhos existentes criarem a jornada operacional.

alter table public.contract_items
  add column if not exists lpu_version integer,
  add column if not exists billing_unit text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'contract_items_lpu_version_check') then
    alter table public.contract_items add constraint contract_items_lpu_version_check check (lpu_version is null or lpu_version > 0);
  end if;
end $$;

create index if not exists contract_items_lpu_snapshot_idx
  on public.contract_items(organization_id, service_id, lpu_version);

create or replace function public.add_guided_conversion_service(
  p_lead_id uuid,
  p_customer_id uuid,
  p_contract_id uuid,
  p_service_id uuid,
  p_lpu_version integer,
  p_quantity numeric,
  p_billing_unit text,
  p_unit_price numeric,
  p_discount_amount numeric,
  p_payment_periodicity text,
  p_installment_count integer,
  p_measurement_count integer,
  p_notes text
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_contract public.contracts%rowtype;
  v_service public.services%rowtype;
  v_item public.contract_items%rowtype;
  v_reference numeric;
  v_minimum numeric;
  v_version integer;
  v_final numeric;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  if p_quantity is null or p_quantity <= 0 then raise exception using errcode='22023', message='A quantidade deve ser maior que zero.'; end if;
  if coalesce(p_discount_amount,0) < 0 then raise exception using errcode='22023', message='O desconto não pode ser negativo.'; end if;
  if nullif(trim(coalesce(p_billing_unit,'')),'') is null then raise exception using errcode='22023', message='A unidade do serviço é obrigatória.'; end if;
  if coalesce(p_payment_periodicity,'one_time') not in ('one_time','monthly','quarterly','semiannual','annual') or coalesce(p_installment_count,1) <= 0 or coalesce(p_measurement_count,1) <= 0 then
    raise exception using errcode='22023', message='Periodicidade, parcelas ou medições inválidas.';
  end if;
  select * into v_contract from public.contracts where id=p_contract_id and organization_id=v_org and customer_id=p_customer_id and status <> 'archived' for update;
  if not found then raise exception using errcode='P0002', message='Contrato da conversão não encontrado.'; end if;
  if not exists (select 1 from public.customers where id=p_customer_id and organization_id=v_org and source_lead_id=p_lead_id and status <> 'archived') then
    raise exception using errcode='P0002', message='Cliente da conversão não encontrado.';
  end if;
  select * into v_service from public.services where id=p_service_id and organization_id=v_org and status='active';
  if not found then raise exception using errcode='P0002', message='Serviço não encontrado ou inativo.'; end if;
  if p_billing_unit <> v_service.billing_unit then raise exception using errcode='22023', message='A unidade informada não corresponde ao catálogo.'; end if;

  select * into v_item from public.contract_items where organization_id=v_org and contract_id=p_contract_id and service_id=p_service_id and status='active' limit 1;
  if found then return jsonb_build_object('contract',to_jsonb(v_contract),'item',to_jsonb(v_item),'already_exists',true); end if;

  if p_lpu_version is not null then
    select reference_price, minimum_price, version into v_reference, v_minimum, v_version
      from public.service_price_history where organization_id=v_org and service_id=p_service_id and version=p_lpu_version;
    if not found then raise exception using errcode='P0002', message='Versão da LPU não encontrada para este serviço.'; end if;
  else
    select reference_price, minimum_price, coalesce((select max(h.version) from public.service_price_history h where h.organization_id=v_org and h.service_id=s.id),1) into v_reference, v_minimum, v_version
      from public.services s where s.id=p_service_id and s.organization_id=v_org;
  end if;
  if p_unit_price is not null and p_unit_price < 0 then raise exception using errcode='22023', message='Valor unitário inválido.'; end if;
  if p_unit_price is not null and p_unit_price <> v_reference and not public.has_org_role(v_org,array['admin']) then raise exception using errcode='42501', message='Alteração de preço exige permissão administrativa.'; end if;
  v_final := round(coalesce(p_unit_price,v_reference) - coalesce(p_discount_amount,0),2);
  if v_final < 0 then raise exception using errcode='22023', message='Preço final inválido.'; end if;
  if v_final < v_minimum and not public.has_org_role(v_org,array['admin']) then raise exception using errcode='42501', message='Desconto abaixo do preço mínimo exige permissão administrativa.'; end if;

  update public.contracts set status='active', installment_count=coalesce(p_installment_count,installment_count), payment_periodicity=coalesce(p_payment_periodicity,payment_periodicity), measurement_count=coalesce(p_measurement_count,measurement_count), notes=coalesce(p_notes,notes), updated_at=now(), updated_by=auth.uid() where id=p_contract_id;
  insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,discount_amount,final_unit_price,line_total,lpu_version,billing_unit,created_by,updated_by)
    values(v_org,p_contract_id,p_service_id,p_quantity,v_reference,v_minimum,coalesce(p_discount_amount,0),v_final,round(p_quantity*v_final,2),v_version,p_billing_unit,auth.uid(),auth.uid()) returning * into v_item;
  update public.contracts set total_amount=(select coalesce(sum(line_total),0) from public.contract_items where organization_id=v_org and contract_id=p_contract_id and status='active'), version=version+1, updated_at=now(), updated_by=auth.uid() where id=p_contract_id returning * into v_contract;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot)
    values(v_org,p_contract_id,v_contract.version,'updated',auth.uid(),jsonb_build_object('guided_conversion',true,'service_id',p_service_id,'lpu_version',v_version,'item',to_jsonb(v_item),'notes',p_notes));
  return jsonb_build_object('contract',to_jsonb(v_contract),'item',to_jsonb(v_item),'total_amount',v_contract.total_amount,'execution_model_code',v_item.execution_model_code);
end;
$$;

revoke all on function public.add_guided_conversion_service(uuid,uuid,uuid,uuid,integer,numeric,text,numeric,numeric,text,integer,integer,text) from public;
grant execute on function public.add_guided_conversion_service(uuid,uuid,uuid,uuid,integer,numeric,text,numeric,numeric,text,integer,integer,text) to authenticated;
