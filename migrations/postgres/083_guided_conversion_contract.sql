-- Contrato separado da seleção de serviço na conversão guiada.
-- O contrato nasce como rascunho; o total permanece calculado no backend após os itens.

alter table public.contracts
  add column if not exists description text,
  add column if not exists initial_competence date,
  add column if not exists responsible_user_id uuid references auth.users(id),
  add column if not exists payment_method text;

create index if not exists contracts_org_responsible_idx
  on public.contracts(organization_id, responsible_user_id);

create or replace function public.create_guided_conversion_contract(
  p_lead_id uuid,
  p_customer_id uuid,
  p_contract_number text,
  p_description text,
  p_start_date date,
  p_end_date date,
  p_initial_competence date,
  p_installment_count integer,
  p_payment_periodicity text,
  p_payment_method text,
  p_responsible_user_id uuid,
  p_notes text
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_customer public.customers%rowtype;
  v_contract public.contracts%rowtype;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  if nullif(trim(coalesce(p_contract_number,'')),'') is null or p_start_date is null then
    raise exception using errcode='22023', message='Número e data inicial do contrato são obrigatórios.';
  end if;
  if p_end_date is not null and p_end_date < p_start_date then
    raise exception using errcode='22023', message='A data final não pode ser anterior à inicial.';
  end if;
  if coalesce(p_installment_count,1) <= 0 or coalesce(p_payment_periodicity,'one_time') not in ('one_time','monthly','quarterly','semiannual','annual') then
    raise exception using errcode='22023', message='Condições de pagamento inválidas.';
  end if;
  if nullif(trim(coalesce(p_payment_method,'')),'') is null then
    raise exception using errcode='22023', message='Forma de pagamento é obrigatória.';
  end if;
  select * into v_customer from public.customers
    where id=p_customer_id and organization_id=v_org and source_lead_id=p_lead_id and status <> 'archived';
  if not found then raise exception using errcode='P0002', message='Cliente da conversão não encontrado.'; end if;
  if p_responsible_user_id is null or not exists (
    select 1 from public.organization_members where organization_id=v_org and user_id=p_responsible_user_id and status='active'
  ) then raise exception using errcode='22023', message='Responsável deve pertencer à organização ativa.'; end if;
  if exists (select 1 from public.contracts where organization_id=v_org and contract_number=trim(p_contract_number) and status <> 'archived') then
    raise exception using errcode='23505', message='Já existe um contrato com este número.';
  end if;
  insert into public.contracts (
    organization_id, customer_id, contract_number, description, start_date, end_date,
    initial_competence, status, notes, total_amount, installment_count,
    payment_periodicity, payment_method, measurement_count, responsible_user_id, created_by, updated_by
  ) values (
    v_org, p_customer_id, trim(p_contract_number), p_description, p_start_date, p_end_date,
    p_initial_competence, 'draft', p_notes, 0, coalesce(p_installment_count,1),
    coalesce(p_payment_periodicity,'one_time'), trim(p_payment_method), 1, p_responsible_user_id, auth.uid(), auth.uid()
  ) returning * into v_contract;
  insert into public.contract_change_history(organization_id, contract_id, version, action, changed_by, snapshot)
    values(v_org, v_contract.id, v_contract.version, 'created', auth.uid(), jsonb_build_object('guided_conversion',true,'items',jsonb_build_array(),'total_amount',0));
  return jsonb_build_object('contract',to_jsonb(v_contract),'total_amount',0,'service_required',true);
end;
$$;

revoke all on function public.create_guided_conversion_contract(uuid,uuid,text,text,date,date,date,integer,text,text,uuid,text) from public;
grant execute on function public.create_guided_conversion_contract(uuid,uuid,text,text,date,date,date,integer,text,text,uuid,text) to authenticated;
