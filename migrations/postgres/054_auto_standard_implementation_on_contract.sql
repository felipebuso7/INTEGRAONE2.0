-- Aplicação automática da norma vinculada ao serviço contratado.
-- Migration aditiva e não destrutiva: preserva serviços e contratos existentes.

alter table public.services add column if not exists standard_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'services_standard_fk') then
    alter table public.services add constraint services_standard_fk
      foreign key (standard_id) references public.standards(id) on delete restrict;
  end if;
end $$;

create index if not exists services_standard_idx on public.services(organization_id, standard_id);

create or replace function public.validate_service_standard_link()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.standard_id is not null and not exists (
    select 1 from public.standards s
    where s.id = new.standard_id
      and s.scope = 'tenant'
      and s.organization_id = new.organization_id
      and s.status = 'active'
  ) then
    raise exception using errcode='23514', message='A norma deve ser ativa e pertencer à organização do serviço.';
  end if;
  return new;
end;
$$;

create trigger services_standard_link_guard
before insert or update of standard_id, organization_id on public.services
for each row execute function public.validate_service_standard_link();

-- Funções específicas preservam a operação histórica de preços e tornam o
-- vínculo da norma parte da mesma transação do cadastro/edição do serviço.
create or replace function public.create_service_with_history_and_standard(
  p_category_id uuid, p_code text, p_name text, p_description text, p_billing_unit text,
  p_periodicity text, p_default_term_days integer, p_reference_price numeric,
  p_minimum_price numeric, p_valid_from date, p_valid_until date, p_standard_id uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_result jsonb; v_service public.services%rowtype;
begin
  if p_standard_id is not null and not exists (
    select 1 from public.standards s where s.id=p_standard_id and s.scope='tenant' and s.organization_id=v_org and s.status='active'
  ) then raise exception using errcode='P0002', message='Norma ativa não encontrada na organização.'; end if;
  v_result := public.create_service_with_history(p_category_id,p_code,p_name,p_description,p_billing_unit,p_periodicity,p_default_term_days,p_reference_price,p_minimum_price,p_valid_from,p_valid_until);
  select s.* into v_service
  from public.services s
  where s.id=(v_result->'service'->>'id')::uuid and s.organization_id=v_org;
  update public.services set standard_id=p_standard_id, updated_at=now(), updated_by=auth.uid() where id=v_service.id and organization_id=v_org returning * into v_service;
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;

create or replace function public.update_service_with_history_and_standard(
  p_service_id uuid, p_category_id uuid, p_code text, p_name text, p_description text,
  p_billing_unit text, p_periodicity text, p_default_term_days integer,
  p_reference_price numeric, p_minimum_price numeric, p_status text,
  p_valid_from date, p_valid_until date, p_standard_id uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_result jsonb; v_service public.services%rowtype;
begin
  if p_standard_id is not null and not exists (
    select 1 from public.standards s where s.id=p_standard_id and s.scope='tenant' and s.organization_id=v_org and s.status='active'
  ) then raise exception using errcode='P0002', message='Norma ativa não encontrada na organização.'; end if;
  v_result := public.update_service_with_history(p_service_id,p_category_id,p_code,p_name,p_description,p_billing_unit,p_periodicity,p_default_term_days,p_reference_price,p_minimum_price,p_status,p_valid_from,p_valid_until);
  update public.services set standard_id=p_standard_id, updated_at=now(), updated_by=auth.uid() where id=p_service_id and organization_id=v_org returning * into v_service;
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;

revoke all on function public.create_service_with_history_and_standard(uuid,text,text,text,text,text,integer,numeric,numeric,date,date,uuid) from public;
grant execute on function public.create_service_with_history_and_standard(uuid,text,text,text,text,text,integer,numeric,numeric,date,date,uuid) to authenticated;
revoke all on function public.update_service_with_history_and_standard(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date,uuid) from public;
grant execute on function public.update_service_with_history_and_standard(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date,uuid) to authenticated;

create or replace function public.create_implementation_for_iso_contract_item()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_service public.services%rowtype; v_contract public.contracts%rowtype; v_standard public.standards%rowtype;
begin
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

create trigger contract_items_auto_standard_implementation
after insert on public.contract_items
for each row when (new.status = 'active')
execute function public.create_implementation_for_iso_contract_item();

-- Impede que uma implantação criada manualmente seja ligada a uma norma
-- diferente daquela definida no serviço contratado.
create or replace function public.validate_implementation_contract_standard()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_service_standard_id uuid;
begin
  if new.contract_item_id is null then
    return new;
  end if;

  select s.standard_id into v_service_standard_id
  from public.contract_items ci
  join public.services s on s.id=ci.service_id and s.organization_id=ci.organization_id
  where ci.id=new.contract_item_id
    and ci.contract_id=new.contract_id
    and ci.organization_id=new.organization_id;

  if v_service_standard_id is null or new.source_standard_id is distinct from v_service_standard_id then
    raise exception using errcode='23514', message='A implantação deve usar a norma vinculada ao serviço contratado.';
  end if;

  return new;
end;
$$;

drop trigger if exists implementations_contract_standard_guard on public.implementations;
create trigger implementations_contract_standard_guard
before insert or update of contract_id, contract_item_id, source_standard_id on public.implementations
for each row execute function public.validate_implementation_contract_standard();

comment on column public.services.standard_id is 'Modelo de norma aplicado automaticamente quando o serviço entra em um contrato.';
