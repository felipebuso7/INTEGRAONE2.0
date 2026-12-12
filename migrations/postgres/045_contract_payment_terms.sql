-- Termos comerciais do contrato, adicionados sem alterar registros existentes.
-- Mantém os totais calculados pela função transacional de contratos.
alter table public.contracts
  add column if not exists installment_count integer not null default 1,
  add column if not exists payment_periodicity text not null default 'one_time',
  add column if not exists measurement_count integer not null default 1;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'contracts_installment_count_check') then
    alter table public.contracts add constraint contracts_installment_count_check check (installment_count > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'contracts_measurement_count_check') then
    alter table public.contracts add constraint contracts_measurement_count_check check (measurement_count > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'contracts_payment_periodicity_check') then
    alter table public.contracts add constraint contracts_payment_periodicity_check check (payment_periodicity in ('one_time','monthly','quarterly','semiannual','annual'));
  end if;
end $$;

create or replace function public.create_contract_with_items(p_payload jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_contract public.contracts%rowtype; v_item jsonb; v_service public.services%rowtype; v_discount numeric; v_final numeric; v_total numeric := 0; v_installments integer := coalesce(nullif(p_payload->>'installment_count','')::integer,1); v_measurements integer := coalesce(nullif(p_payload->>'measurement_count','')::integer,1); v_periodicity text := coalesce(nullif(p_payload->>'payment_periodicity',''),'one_time');
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then raise exception using errcode='42501', message='Permissão insuficiente.'; end if;
  if coalesce(jsonb_array_length(p_items), 0) < 1 then raise exception using errcode='22023', message='O contrato deve possuir ao menos um serviço.'; end if;
  if nullif(trim(p_payload->>'contract_number'),'') is null or nullif(p_payload->>'start_date','') is null then raise exception using errcode='22023', message='Número e início do contrato são obrigatórios.'; end if;
  if v_installments <= 0 or v_measurements <= 0 or v_periodicity not in ('one_time','monthly','quarterly','semiannual','annual') then raise exception using errcode='22023', message='Condições de pagamento inválidas.'; end if;
  if not exists (select 1 from public.customers where id=(p_payload->>'customer_id')::uuid and organization_id=v_org and status <> 'archived') then raise exception using errcode='P0002', message='Cliente não encontrado.'; end if;
  if (p_payload->>'end_date') is not null and (p_payload->>'end_date')::date < (p_payload->>'start_date')::date then raise exception using errcode='22023', message='Vigência inválida.'; end if;
  insert into public.contracts(organization_id,customer_id,contract_number,start_date,end_date,status,notes,installment_count,payment_periodicity,measurement_count,created_by,updated_by)
  values(v_org,(p_payload->>'customer_id')::uuid,trim(p_payload->>'contract_number'),(p_payload->>'start_date')::date,nullif(p_payload->>'end_date','')::date,coalesce(p_payload->>'status','draft'),p_payload->>'notes',v_installments,v_periodicity,v_measurements,auth.uid(),auth.uid()) returning * into v_contract;
  for v_item in select * from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) loop
    select * into v_service from public.services where id=(v_item->>'service_id')::uuid and organization_id=v_org and status='active';
    if not found then raise exception using errcode='P0002', message='Serviço não encontrado ou arquivado.'; end if;
    v_discount := coalesce((v_item->>'discount_amount')::numeric,0);
    if coalesce((v_item->>'quantity')::numeric,0) <= 0 then raise exception using errcode='22023', message='A quantidade deve ser maior que zero.'; end if;
    if v_discount < 0 then raise exception using errcode='22023', message='O desconto não pode ser negativo.'; end if;
    v_final := round(v_service.reference_price - v_discount,2);
    if v_final < v_service.minimum_price and not public.has_org_role(v_org, array['admin']) then raise exception using errcode='42501', message='Preço abaixo do mínimo exige permissão.'; end if;
    if v_final < 0 then raise exception using errcode='22023', message='Preço final inválido.'; end if;
    insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,discount_amount,final_unit_price,line_total,created_by,updated_by)
    values(v_org,v_contract.id,v_service.id,(v_item->>'quantity')::numeric,v_service.reference_price,v_service.minimum_price,v_discount,v_final,round((v_item->>'quantity')::numeric*v_final,2),auth.uid(),auth.uid());
    v_total := v_total + round((v_item->>'quantity')::numeric*v_final,2);
  end loop;
  update public.contracts set total_amount=v_total where id=v_contract.id returning * into v_contract;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot) values(v_org,v_contract.id,1,'created',auth.uid(),jsonb_build_object('items',p_items,'total_amount',v_total,'installment_count',v_installments,'payment_periodicity',v_periodicity,'measurement_count',v_measurements));
  return jsonb_build_object('contract',to_jsonb(v_contract),'total_amount',v_total);
end;
$$;

create or replace function public.update_contract_with_items(p_contract_id uuid, p_payload jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_contract public.contracts%rowtype; v_item jsonb; v_service public.services%rowtype; v_discount numeric; v_final numeric; v_total numeric := 0; v_installments integer; v_measurements integer; v_periodicity text;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then raise exception using errcode='42501', message='Permissão insuficiente.'; end if;
  select * into v_contract from public.contracts where id=p_contract_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Contrato não encontrado.'; end if;
  if v_contract.status = 'archived' then raise exception using errcode='22023', message='Contrato arquivado não pode ser alterado.'; end if;
  if coalesce(jsonb_array_length(p_items), 0) < 1 then raise exception using errcode='22023', message='O contrato deve possuir ao menos um serviço.'; end if;
  v_installments := coalesce(nullif(p_payload->>'installment_count','')::integer,v_contract.installment_count);
  v_measurements := coalesce(nullif(p_payload->>'measurement_count','')::integer,v_contract.measurement_count);
  v_periodicity := coalesce(nullif(p_payload->>'payment_periodicity',''),v_contract.payment_periodicity);
  if v_installments <= 0 or v_measurements <= 0 or v_periodicity not in ('one_time','monthly','quarterly','semiannual','annual') then raise exception using errcode='22023', message='Condições de pagamento inválidas.'; end if;
  if not exists (select 1 from public.customers where id=(p_payload->>'customer_id')::uuid and organization_id=v_org and status <> 'archived') then raise exception using errcode='P0002', message='Cliente não encontrado.'; end if;
  update public.contract_items set status='archived', archived_at=now(), updated_at=now(), updated_by=auth.uid() where contract_id=p_contract_id and organization_id=v_org and status='active';
  update public.contracts set customer_id=case when p_payload ? 'customer_id' then (p_payload->>'customer_id')::uuid else customer_id end, contract_number=case when p_payload ? 'contract_number' then coalesce(nullif(trim(p_payload->>'contract_number'),''),contract_number) else contract_number end, start_date=case when p_payload ? 'start_date' then coalesce(nullif(p_payload->>'start_date','')::date,start_date) else start_date end, end_date=case when p_payload ? 'end_date' then nullif(p_payload->>'end_date','')::date else end_date end, status=case when p_payload ? 'status' then coalesce(nullif(p_payload->>'status',''),status) else status end, notes=case when p_payload ? 'notes' then p_payload->>'notes' else notes end, installment_count=v_installments,payment_periodicity=v_periodicity,measurement_count=v_measurements,version=version+1,updated_at=now(),updated_by=auth.uid() where id=p_contract_id returning * into v_contract;
  if v_contract.end_date is not null and v_contract.end_date < v_contract.start_date then raise exception using errcode='22023', message='Vigência inválida.'; end if;
  for v_item in select * from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) loop
    select * into v_service from public.services where id=(v_item->>'service_id')::uuid and organization_id=v_org and status='active';
    if not found then raise exception using errcode='P0002', message='Serviço não encontrado ou arquivado.'; end if;
    v_discount := coalesce((v_item->>'discount_amount')::numeric,0); v_final := round(v_service.reference_price-v_discount,2);
    if coalesce((v_item->>'quantity')::numeric,0) <= 0 or v_discount < 0 or v_final < 0 then raise exception using errcode='22023', message='Preço, quantidade ou desconto inválidos.'; end if;
    if v_final < v_service.minimum_price and not public.has_org_role(v_org,array['admin']) then raise exception using errcode='42501', message='Preço abaixo do mínimo exige permissão.'; end if;
    insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,discount_amount,final_unit_price,line_total,created_by,updated_by)
    values(v_org,p_contract_id,v_service.id,(v_item->>'quantity')::numeric,v_service.reference_price,v_service.minimum_price,v_discount,v_final,round((v_item->>'quantity')::numeric*v_final,2),auth.uid(),auth.uid());
    v_total := v_total + round((v_item->>'quantity')::numeric*v_final,2);
  end loop;
  update public.contracts set total_amount=v_total returning * into v_contract;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot) values(v_org,p_contract_id,v_contract.version,'updated',auth.uid(),jsonb_build_object('items',p_items,'total_amount',v_total));
  return jsonb_build_object('contract',to_jsonb(v_contract),'total_amount',v_total);
end;
$$;

revoke all on function public.create_contract_with_items(jsonb,jsonb) from public;
grant execute on function public.create_contract_with_items(jsonb,jsonb) to authenticated;
revoke all on function public.update_contract_with_items(uuid,jsonb,jsonb) from public;
grant execute on function public.update_contract_with_items(uuid,jsonb,jsonb) to authenticated;
