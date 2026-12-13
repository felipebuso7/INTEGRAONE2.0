-- Conversão guiada e retomável de lead para cliente.
-- Não destrói dados: preserva a conversão histórica e adiciona estado de configuração.

alter table public.customers
  add column if not exists conversion_setup_status text not null default 'complete';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'customers_conversion_setup_status_check') then
    alter table public.customers add constraint customers_conversion_setup_status_check
      check (conversion_setup_status in ('pending', 'complete'));
  end if;
end $$;

create index if not exists customers_org_conversion_setup_idx
  on public.customers(organization_id, source_lead_id, conversion_setup_status);

create or replace function public.start_guided_lead_conversion(
  p_lead_id uuid,
  p_legal_name text,
  p_trade_name text,
  p_tax_id text,
  p_contact_name text,
  p_email text,
  p_phone text,
  p_address jsonb,
  p_responsible_user_id uuid,
  p_status text,
  p_notes text
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_lead public.leads%rowtype;
  v_customer public.customers%rowtype;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  if length(trim(coalesce(p_legal_name,''))) < 2 then
    raise exception using errcode='22023', message='Razão social/nome é obrigatória.';
  end if;
  if coalesce(p_status, 'active') not in ('active', 'inactive') then
    raise exception using errcode='22023', message='Status do cliente inválido.';
  end if;
  if p_responsible_user_id is null or not exists (
    select 1 from public.organization_members
    where organization_id=v_org and user_id=p_responsible_user_id and status='active'
  ) then
    raise exception using errcode='22023', message='Responsável deve pertencer à organização ativa.';
  end if;

  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Lead não encontrado.'; end if;

  select * into v_customer from public.customers
  where organization_id=v_org and source_lead_id=p_lead_id
  for update;
  if found then
    if v_customer.conversion_setup_status = 'complete' then
      raise exception using errcode='23505', message='Lead já convertido.';
    end if;
    update public.customers set
      legal_name=trim(p_legal_name), trade_name=nullif(trim(p_trade_name),''),
      tax_id=nullif(trim(p_tax_id),''), contact_name=nullif(trim(p_contact_name),''),
      email=nullif(trim(p_email),''), phone=nullif(trim(p_phone),''),
      address=coalesce(p_address,'{}'::jsonb), responsible_user_id=p_responsible_user_id,
      status=coalesce(p_status, 'active'), notes=p_notes, updated_at=now()
    where id=v_customer.id and organization_id=v_org
    returning * into v_customer;
  else
    if v_lead.conversion_status='converted' then
      raise exception using errcode='23505', message='Lead já convertido.';
    end if;
    if p_tax_id is not null and length(trim(p_tax_id)) > 0 and exists (
      select 1 from public.customers where organization_id=v_org and lower(trim(tax_id))=lower(trim(p_tax_id)) and status <> 'archived'
    ) then raise exception using errcode='23505', message='Já existe um cliente com este CNPJ.'; end if;
    if exists (
      select 1 from public.customers where organization_id=v_org and lower(trim(legal_name))=lower(trim(p_legal_name)) and status <> 'archived'
    ) then raise exception using errcode='23505', message='Já existe um cliente com este nome.'; end if;
    insert into public.customers (
      organization_id, source_lead_id, legal_name, trade_name, tax_id, contact_name,
      email, phone, address, responsible_user_id, status, notes, converted_at, converted_by,
      conversion_setup_status
    ) values (
      v_org, p_lead_id, trim(p_legal_name), nullif(trim(p_trade_name),''), nullif(trim(p_tax_id),''),
      nullif(trim(p_contact_name),''), nullif(trim(p_email),''), nullif(trim(p_phone),''),
      coalesce(p_address,'{}'::jsonb), p_responsible_user_id, coalesce(p_status, 'active'), p_notes, now(), auth.uid(), 'pending'
    ) returning * into v_customer;
    insert into public.audit_events(actor_user_id, organization_id, event_type, metadata_json)
      values (auth.uid(), v_org, 'lead_conversion_started', jsonb_build_object('lead_id',p_lead_id,'customer_id',v_customer.id));
  end if;
  return jsonb_build_object('customer',to_jsonb(v_customer),'lead',to_jsonb(v_lead),'completed',false);
end;
$$;

revoke all on function public.start_guided_lead_conversion(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) from public;
grant execute on function public.start_guided_lead_conversion(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) to authenticated;

create or replace function public.finalize_guided_lead_conversion(p_lead_id uuid, p_customer_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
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
  select * into v_customer from public.customers
    where id=p_customer_id and organization_id=v_org and source_lead_id=p_lead_id for update;
  if not found then raise exception using errcode='P0002', message='Configuração do cliente não encontrada.'; end if;
  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Lead não encontrado.'; end if;

  select c.id, ci.id into v_contract_id, v_item_id
    from public.contracts c join public.contract_items ci on ci.contract_id=c.id and ci.organization_id=c.organization_id
    where c.organization_id=v_org and c.customer_id=p_customer_id and c.status <> 'archived' and ci.status='active'
    order by c.created_at desc limit 1;
  if v_contract_id is null or v_item_id is null then
    raise exception using errcode='22023', message='Cadastre o contrato e o primeiro serviço antes de concluir a conversão.';
  end if;
  select id into v_execution_id from public.service_execution_instances
    where organization_id=v_org and contract_item_id=v_item_id limit 1;
  if v_execution_id is null then
    raise exception using errcode='22023', message='A execução operacional do serviço ainda não foi criada.';
  end if;

  update public.customers set conversion_setup_status='complete', updated_at=now()
    where id=p_customer_id and organization_id=v_org;
  update public.leads set conversion_status='converted', converted_at=coalesce(converted_at,now()), converted_by=coalesce(converted_by,auth.uid()), updated_by=auth.uid(), updated_at=now()
    where id=p_lead_id and organization_id=v_org;
  insert into public.audit_events(actor_user_id, organization_id, event_type, metadata_json)
    values (auth.uid(), v_org, 'lead_conversion_completed', jsonb_build_object('lead_id',p_lead_id,'customer_id',p_customer_id,'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id));
  return jsonb_build_object('completed',true,'customer_id',p_customer_id,'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id);
end;
$$;

revoke all on function public.finalize_guided_lead_conversion(uuid,uuid) from public;
grant execute on function public.finalize_guided_lead_conversion(uuid,uuid) to authenticated;
