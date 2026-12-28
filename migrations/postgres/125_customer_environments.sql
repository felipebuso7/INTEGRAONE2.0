-- Commercial customer stays in its source organization. Its workspace starts empty.
create table public.customer_environments (
  customer_id uuid primary key,
  organization_id uuid not null,
  environment_id uuid not null unique references public.organizations(id),
  cnpj text not null unique check (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
  administrator_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key (customer_id, organization_id) references public.customers(id, organization_id),
  foreign key (environment_id, administrator_id) references public.organization_members(organization_id,user_id),
  check (environment_id <> organization_id)
);
alter table public.customer_environments enable row level security;
revoke all on public.customer_environments from public, anon, authenticated;
grant select on public.customer_environments to authenticated;
create policy customer_environments_read on public.customer_environments for select to authenticated
using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','commercial']));

create function public.customer_document_key(document text) returns text
language sql immutable set search_path=pg_catalog as $$
  select nullif(upper(regexp_replace(document,'[./[:space:]-]','','g')),'')
$$;
create function public.valid_customer_cnpj(document text) returns boolean
language plpgsql immutable set search_path=pg_catalog,public as $$
declare key text:=public.customer_document_key(document); amount integer; digit integer; position integer; size integer;
begin
  if key is null or key !~ '^[0-9A-Z]{12}[0-9]{2}$' or key ~ '^([0-9])\1{13}$' then return false; end if;
  for size in 12..13 loop
    amount:=0;
    for position in 1..size loop
      amount:=amount+(ascii(substr(key,position,1))-48)*(((size-position)%8)+2);
    end loop;
    digit:=case when amount%11<2 then 0 else 11-amount%11 end;
    if substr(key,size+1,1)<>digit::text then return false;end if;
  end loop;
  return true;
end $$;

create index customers_environment_document_idx on public.customers(organization_id,public.customer_document_key(tax_id))
where status<>'archived';

create function public.guard_customer_environment_document() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare document_key text:=public.customer_document_key(new.tax_id);
begin
  if tg_op='UPDATE' and exists(select 1 from public.customer_environments where customer_id=old.id and cnpj is distinct from document_key) then
    raise check_violation using message='CNPJ de cliente vinculado exige reconciliação administrativa.';
  end if;
  if new.status='archived' or document_key is null then return new; end if;
  if tg_op='UPDATE' and new.organization_id=old.organization_id and old.status<>'archived'
    and document_key is not distinct from public.customer_document_key(old.tax_id) then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.organization_id::text||':'||document_key,125));
  if exists(select 1 from public.customers c where c.organization_id=new.organization_id
    and c.id<>new.id and c.status<>'archived' and public.customer_document_key(c.tax_id)=document_key) then
    raise unique_violation using message='Já existe um cliente com este documento.';
  end if;
  return new;
end $$;
revoke all on function public.guard_customer_environment_document() from public,anon,authenticated;
create trigger customer_environment_document_guard before insert or update of tax_id,status,organization_id on public.customers
for each row execute function public.guard_customer_environment_document();

create function public.ensure_customer_environment(target uuid, actor uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare customer public.customers%rowtype; link public.customer_environments%rowtype; workspace public.organizations%rowtype;
begin
  select * into strict customer from public.customers where id=target for update;
  select * into link from public.customer_environments where customer_id=target;
  if not found then
    if exists(select 1 from public.customer_environments where environment_id=customer.organization_id) then raise insufficient_privilege using message='Ambiente de cliente não pode provisionar outro ambiente.';end if;
    if not public.valid_customer_cnpj(customer.tax_id) then raise invalid_parameter_value using message='Informe um CNPJ válido para criar o ambiente.'; end if;
    if not public.valid_customer_cnpj(customer.tax_id) then raise invalid_parameter_value using message='Informe um CNPJ válido para criar o ambiente.'; end if;
    if customer.status='archived' then raise check_violation using message='Cliente arquivado.'; end if;
    if not exists(select 1 from public.organization_members where organization_id=customer.organization_id
      and user_id=customer.responsible_user_id and status='active') then
      raise check_violation using message='O cliente precisa de um responsável ativo na empresa.';
    end if;
    insert into public.organizations(name,slug,created_by)
      values(customer.legal_name,'cliente-'||customer.id::text,actor) returning * into workspace;
    insert into public.organization_members(organization_id,user_id,role_key,profile_key,status)
      values(workspace.id,customer.responsible_user_id,'admin','admin','active');
    insert into public.customer_environments(customer_id,organization_id,environment_id,administrator_id,cnpj)
      values(customer.id,customer.organization_id,workspace.id,customer.responsible_user_id,public.customer_document_key(customer.tax_id)) returning * into link;
    insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
      values(actor,customer.organization_id,'customer_environment_created',to_jsonb(link));
  else
    select * into strict workspace from public.organizations where id=link.environment_id;
  end if;
  return to_jsonb(link)||jsonb_build_object('id',workspace.id,'name',workspace.name,'status',workspace.status);
end $$;
revoke all on function public.ensure_customer_environment(uuid,uuid) from public,anon,authenticated;

create function public.provision_new_customer_environment() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  perform public.ensure_customer_environment(new.id,coalesce(auth.uid(),new.converted_by));
  return new;
end $$;
revoke all on function public.provision_new_customer_environment() from public,anon,authenticated;
create trigger customer_environment_create after insert or update of status on public.customers
for each row when (new.source_lead_id is not null and new.status in ('active','inactive'))
execute function public.provision_new_customer_environment();

-- Admin preview and bounded backfill. Duplicate legacy documents and invalid owners need review.
create function public.backfill_customer_environments(p_apply boolean default false,p_limit integer default 100)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); row record; report jsonb:='[]'; enabled boolean:=coalesce(p_apply,false);
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin']) then raise insufficient_privilege; end if;
  for row in select c.id,
    case when not public.valid_customer_cnpj(c.tax_id) then 'cnpj_invalido_ou_ausente'
    when exists(select 1 from public.customer_environments e where e.cnpj=public.customer_document_key(c.tax_id)) then 'cnpj_vinculado_a_outro_cliente'
    when exists(select 1 from public.organizations o where o.slug='cliente-'||c.id::text) then 'ambiente_preexistente_sem_vinculo'
    when not exists(select 1 from public.organization_members m where m.organization_id=org
      and m.user_id=c.responsible_user_id and m.status='active') then 'responsavel_inativo'
    when exists(select 1 from public.customers d where d.organization_id=org and d.id<>c.id and d.status<>'archived'
      and public.customer_document_key(d.tax_id)=public.customer_document_key(c.tax_id)) then 'documento_duplicado' end as blocker
    from public.customers c where c.organization_id=org and c.status<>'archived'
      and (c.status='active' or c.source_lead_id is not null)
      and not exists(select 1 from public.customer_environments e where e.customer_id=c.id)
    order by c.id limit least(greatest(coalesce(p_limit,100),1),1000)
  loop
    report:=report||jsonb_build_array(jsonb_build_object('customer_id',row.id,'blocker',row.blocker,
      'environment',case when enabled and row.blocker is null then public.ensure_customer_environment(row.id,auth.uid()) end));
  end loop;
  return jsonb_build_object('apply',enabled,'records',report);
end $$;
revoke all on function public.backfill_customer_environments(boolean,integer) from public,anon;
grant execute on function public.backfill_customer_environments(boolean,integer) to authenticated;

alter table public.leads add column converted_customer_id uuid;
alter table public.leads add constraint leads_converted_customer_scope_fk
  foreign key (converted_customer_id,organization_id) references public.customers(id,organization_id);

-- An existing customer goes straight to the regular contract flow.
create function public.reuse_customer_for_lead(target_lead uuid, org uuid, document text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare stored public.customers%rowtype; lead public.leads%rowtype; normalized text:=public.customer_document_key(document);
begin
  if not public.valid_customer_cnpj(document) then
    raise invalid_parameter_value using message='Informe um CNPJ válido para criar o ambiente.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(org::text||':'||normalized,125));
  if (select count(*) from public.customers c where c.organization_id=org and c.status<>'archived'
      and public.customer_document_key(c.tax_id)=normalized)>1 then
    raise unique_violation using message='CNPJ duplicado na carteira. Solicite reconciliação.';
  end if;
  select * into stored from public.customers c where c.organization_id=org and c.status<>'archived'
    and public.customer_document_key(c.tax_id)=normalized for update;
  if not found then return null;end if;
  if stored.conversion_setup_status<>'complete' then
    raise check_violation using message='O cliente possui outra conversão pendente.';
  end if;
  update public.leads set converted_customer_id=stored.id,conversion_status='converted',converted_by=auth.uid(),
    converted_at=now(),updated_by=auth.uid(),updated_at=now() where id=target_lead and organization_id=org returning * into strict lead;
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),org,'lead_linked_to_existing_customer',jsonb_build_object('lead_id',target_lead,'customer_id',stored.id));
  return jsonb_build_object('customer',to_jsonb(stored),'lead',to_jsonb(lead),'environment',
    public.ensure_customer_environment(stored.id,auth.uid()),'completed',true,'reused',true);
end $$;
revoke all on function public.reuse_customer_for_lead(uuid,uuid,text) from public,anon,authenticated;
create or replace function public.convert_lead_to_customer(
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
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_org uuid;
  v_lead public.leads%rowtype;
  v_customer public.customers%rowtype;
  reused jsonb;
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode='42501';
  end if;

  v_org := public.active_org_id();
  if v_org is null or not public.has_org_role(v_org,array['admin','manager','commercial']) then
    raise exception 'Permissão insuficiente.' using errcode='42501';
  end if;
  if exists(select 1 from public.customer_environments where environment_id=v_org) then raise insufficient_privilege using message='Permissão insuficiente. A conversão pertence à operação central.';end if;
  if length(trim(coalesce(p_legal_name,''))) < 2 then
    raise exception 'Razão social/nome é obrigatória.' using errcode='22023';
  end if;
  if p_status is null or p_status not in ('active','inactive','archived') then
    raise exception 'Status do cliente inválido.' using errcode='22023';
  end if;
  if p_status='archived' then raise check_violation using message='A conversão exige um cliente ativo ou inativo.'; end if;
  if p_responsible_user_id is null or not exists (
    select 1 from public.organization_members
    where organization_id=v_org and user_id=p_responsible_user_id and status='active'
  ) then
    raise exception 'Responsável deve pertencer à organização ativa.' using errcode='22023';
  end if;

  select * into v_lead
  from public.leads
  where id=p_lead_id and organization_id=v_org
  for update;
  if not found then raise exception 'Lead não encontrado.' using errcode='P0002'; end if;
  if public.has_org_role(v_org,array['commercial']) and not public.has_org_role(v_org,array['admin','manager']) and v_lead.assigned_to is distinct from auth.uid() then raise no_data_found using message='Lead não encontrado.'; end if;
  select * into v_customer from public.customers where organization_id=v_org and (source_lead_id=p_lead_id or id=v_lead.converted_customer_id) for update;
  if found then
    return jsonb_build_object('customer',to_jsonb(v_customer),'lead',to_jsonb(v_lead),'environment',public.ensure_customer_environment(v_customer.id,auth.uid()),'completed',v_lead.conversion_status='converted','reused',v_lead.converted_customer_id is not null);
  end if;
  if v_lead.conversion_status='converted' then raise exception 'Lead já convertido.' using errcode='23505'; end if;

  reused:=public.reuse_customer_for_lead(p_lead_id,v_org,p_tax_id);
  if reused is not null then return reused;end if;
  if p_tax_id is not null and length(trim(p_tax_id)) > 0 and exists (
    select 1 from public.customers
    where organization_id=v_org and lower(trim(tax_id))=lower(trim(p_tax_id)) and status <> 'archived'
  ) then
    raise exception 'Já existe um cliente com este CNPJ.' using errcode='23505';
  end if;
  if exists (
    select 1 from public.customers
    where organization_id=v_org and lower(trim(legal_name))=lower(trim(p_legal_name)) and status <> 'archived'
  ) then
    raise exception 'Já existe um cliente com este nome.' using errcode='23505';
  end if;

  insert into public.customers (
    organization_id,source_lead_id,legal_name,trade_name,tax_id,contact_name,email,phone,
    address,responsible_user_id,status,notes,converted_at,converted_by
  ) values (
    v_org,p_lead_id,trim(p_legal_name),nullif(trim(p_trade_name),''),nullif(trim(p_tax_id),''),
    nullif(trim(p_contact_name),''),nullif(trim(p_email),''),nullif(trim(p_phone),''),
    coalesce(p_address,'{}'::jsonb),p_responsible_user_id,p_status,p_notes,now(),auth.uid()
  ) returning * into v_customer;

  update public.leads
  set conversion_status='converted', converted_at=now(), converted_by=auth.uid(), updated_by=auth.uid(), updated_at=now()
  where id=p_lead_id and organization_id=v_org;

  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
  values (auth.uid(),v_org,'lead_converted_to_customer',jsonb_build_object('lead_id',p_lead_id,'customer_id',v_customer.id));

  return jsonb_build_object(
    'customer',to_jsonb(v_customer),
    'environment',public.ensure_customer_environment(v_customer.id,auth.uid()),
    'lead',(select to_jsonb(l) from public.leads l where l.id=p_lead_id)
  );
end;
$$;

revoke all on function public.convert_lead_to_customer(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) from public;
grant execute on function public.convert_lead_to_customer(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) to authenticated;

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
language plpgsql security definer set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_lead public.leads%rowtype;
  v_customer public.customers%rowtype;
  reused jsonb;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  if exists(select 1 from public.customer_environments where environment_id=v_org) then raise insufficient_privilege using message='Permissão insuficiente. A conversão pertence à operação central.';end if;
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
  where organization_id=v_org and (source_lead_id=p_lead_id or id=v_lead.converted_customer_id)
  for update;
  if found then
    if v_customer.conversion_setup_status = 'complete' then
      return jsonb_build_object('customer',to_jsonb(v_customer),'lead',to_jsonb(v_lead),'environment',public.ensure_customer_environment(v_customer.id,auth.uid()),'completed',true,'reused',v_lead.converted_customer_id is not null);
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
    reused:=public.reuse_customer_for_lead(p_lead_id,v_org,p_tax_id);
  if reused is not null then return reused;end if;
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
  return jsonb_build_object('customer',to_jsonb(v_customer),'lead',to_jsonb(v_lead),'environment',public.ensure_customer_environment(v_customer.id,auth.uid()),'completed',false);
end;
$$;

revoke all on function public.start_guided_lead_conversion(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) from public;
grant execute on function public.start_guided_lead_conversion(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) to authenticated;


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

revoke all on function public.finalize_guided_lead_conversion(uuid,uuid) from public;
grant execute on function public.finalize_guided_lead_conversion(uuid,uuid) to authenticated;
