-- Contratos básicos e itens da LPU. Não destrutiva.
-- Requer migrations 003 (clientes) e 007 (serviços).

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null,
  contract_number text not null,
  start_date date not null,
  end_date date,
  status text not null default 'draft' check (status in ('draft','active','suspended','completed','cancelled','archived')),
  notes text,
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  version integer not null default 1 check (version > 0),
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint contracts_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint contracts_number_org_unique unique (organization_id, contract_number),
  constraint contracts_dates_check check (end_date is null or end_date >= start_date),
  constraint contracts_id_org_unique unique (id, organization_id)
);
create index if not exists contracts_org_status_idx on public.contracts(organization_id, status);
create index if not exists contracts_org_customer_idx on public.contracts(organization_id, customer_id);

create table if not exists public.contract_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_id uuid not null,
  service_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0),
  reference_unit_price numeric(14,2) not null check (reference_unit_price >= 0),
  minimum_unit_price numeric(14,2) not null check (minimum_unit_price >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  final_unit_price numeric(14,2) not null check (final_unit_price >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  status text not null default 'active' check (status in ('active','archived')),
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint contract_items_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete cascade,
  constraint contract_items_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict
);
create index if not exists contract_items_contract_idx on public.contract_items(contract_id, status);
create index if not exists contract_items_service_idx on public.contract_items(organization_id, service_id);

create table if not exists public.contract_change_history (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_id uuid not null, version integer not null, action text not null check (action in ('created','updated','archived')),
  changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null default '{}'::jsonb,
  constraint contract_history_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete cascade
);
create index if not exists contract_history_contract_idx on public.contract_change_history(contract_id, changed_at desc);

alter table public.contracts enable row level security;
alter table public.contract_items enable row level security;
alter table public.contract_change_history enable row level security;

drop policy if exists contracts_read_scoped on public.contracts;
create policy contracts_read_scoped on public.contracts for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists contracts_write_scoped on public.contracts;
create policy contracts_write_scoped on public.contracts for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
drop policy if exists contract_items_read_scoped on public.contract_items;
create policy contract_items_read_scoped on public.contract_items for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists contract_items_write_scoped on public.contract_items;
create policy contract_items_write_scoped on public.contract_items for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
drop policy if exists contract_history_read_scoped on public.contract_change_history;
create policy contract_history_read_scoped on public.contract_change_history for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));

create or replace function public.create_contract_with_items(p_payload jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_contract public.contracts%rowtype; v_item jsonb; v_service public.services%rowtype; v_discount numeric; v_final numeric; v_total numeric := 0;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then raise exception using errcode='42501', message='Permissão insuficiente.'; end if;
  if coalesce(jsonb_array_length(p_items), 0) < 1 then raise exception using errcode='22023', message='O contrato deve possuir ao menos um serviço.'; end if;
  if nullif(trim(p_payload->>'contract_number'),'') is null or nullif(p_payload->>'start_date','') is null then raise exception using errcode='22023', message='Número e início do contrato são obrigatórios.'; end if;
  if not exists (select 1 from public.customers where id=(p_payload->>'customer_id')::uuid and organization_id=v_org and status <> 'archived') then raise exception using errcode='P0002', message='Cliente não encontrado.'; end if;
  if nullif(trim(p_payload->>'contract_number'),'') is null then raise exception using errcode='22023', message='Número do contrato é obrigatório.'; end if;
  if (p_payload->>'end_date') is not null and (p_payload->>'end_date')::date < (p_payload->>'start_date')::date then raise exception using errcode='22023', message='Vigência inválida.'; end if;
  insert into public.contracts(organization_id,customer_id,contract_number,start_date,end_date,status,notes,created_by,updated_by)
  values(v_org,(p_payload->>'customer_id')::uuid,trim(p_payload->>'contract_number'),(p_payload->>'start_date')::date,nullif(p_payload->>'end_date','')::date,coalesce(p_payload->>'status','draft'),p_payload->>'notes',auth.uid(),auth.uid()) returning * into v_contract;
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
  update public.contracts set total_amount=v_total where id=v_contract.id;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot) values(v_org,v_contract.id,1,'created',auth.uid(),jsonb_build_object('items',p_items,'total_amount',v_total));
  return jsonb_build_object('contract',(select to_jsonb(c) from public.contracts c where c.id=v_contract.id),'total_amount',v_total);
end;
$$;
revoke all on function public.create_contract_with_items(jsonb,jsonb) from public;
grant execute on function public.create_contract_with_items(jsonb,jsonb) to authenticated;

create or replace function public.update_contract_with_items(p_contract_id uuid, p_payload jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_contract public.contracts%rowtype; v_item jsonb; v_service public.services%rowtype; v_discount numeric; v_final numeric; v_total numeric := 0;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then raise exception using errcode='42501', message='Permissão insuficiente.'; end if;
  select * into v_contract from public.contracts where id=p_contract_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Contrato não encontrado.'; end if;
  if v_contract.status = 'archived' then raise exception using errcode='22023', message='Contrato arquivado não pode ser alterado.'; end if;
  if coalesce(jsonb_array_length(p_items), 0) < 1 then raise exception using errcode='22023', message='O contrato deve possuir ao menos um serviço.'; end if;
  if not exists (select 1 from public.customers where id=(p_payload->>'customer_id')::uuid and organization_id=v_org and status <> 'archived') then raise exception using errcode='P0002', message='Cliente não encontrado.'; end if;
  update public.contract_items set status='archived', archived_at=now(), updated_at=now(), updated_by=auth.uid() where contract_id=p_contract_id and organization_id=v_org and status='active';
  update public.contracts set customer_id=case when p_payload ? 'customer_id' then (p_payload->>'customer_id')::uuid else customer_id end, contract_number=case when p_payload ? 'contract_number' then coalesce(nullif(trim(p_payload->>'contract_number'),''),contract_number) else contract_number end, start_date=case when p_payload ? 'start_date' then coalesce(nullif(p_payload->>'start_date','')::date,start_date) else start_date end, end_date=case when p_payload ? 'end_date' then nullif(p_payload->>'end_date','')::date else end_date end, status=case when p_payload ? 'status' then coalesce(nullif(p_payload->>'status',''),status) else status end, notes=case when p_payload ? 'notes' then p_payload->>'notes' else notes end, version=version+1, updated_at=now(), updated_by=auth.uid() where id=p_contract_id returning * into v_contract;
  if v_contract.end_date is not null and v_contract.end_date < v_contract.start_date then raise exception using errcode='22023', message='Vigência inválida.'; end if;
  for v_item in select * from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) loop
    select * into v_service from public.services where id=(v_item->>'service_id')::uuid and organization_id=v_org and status='active';
    if not found then raise exception using errcode='P0002', message='Serviço não encontrado ou arquivado.'; end if;
    v_discount := coalesce((v_item->>'discount_amount')::numeric,0); v_final := round(v_service.reference_price-v_discount,2);
    if coalesce((v_item->>'quantity')::numeric,0) <= 0 then raise exception using errcode='22023', message='A quantidade deve ser maior que zero.'; end if;
    if v_discount < 0 then raise exception using errcode='22023', message='O desconto não pode ser negativo.'; end if;
    if v_final < v_service.minimum_price and not public.has_org_role(v_org,array['admin']) then raise exception using errcode='42501', message='Preço abaixo do mínimo exige permissão.'; end if;
    if v_final < 0 then raise exception using errcode='22023', message='Preço final inválido.'; end if;
    insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,discount_amount,final_unit_price,line_total,created_by,updated_by)
    values(v_org,p_contract_id,v_service.id,(v_item->>'quantity')::numeric,v_service.reference_price,v_service.minimum_price,v_discount,v_final,round((v_item->>'quantity')::numeric*v_final,2),auth.uid(),auth.uid());
    v_total := v_total + round((v_item->>'quantity')::numeric*v_final,2);
  end loop;
  update public.contracts set total_amount=v_total where id=p_contract_id returning * into v_contract;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot) values(v_org,p_contract_id,v_contract.version,'updated',auth.uid(),jsonb_build_object('items',p_items,'total_amount',v_total));
  return jsonb_build_object('contract',to_jsonb(v_contract),'total_amount',v_total);
end;
$$;
revoke all on function public.update_contract_with_items(uuid,jsonb,jsonb) from public;
grant execute on function public.update_contract_with_items(uuid,jsonb,jsonb) to authenticated;

create or replace function public.archive_contract(p_contract_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_contract public.contracts%rowtype;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then raise exception using errcode='42501', message='Permissão insuficiente.'; end if;
  select * into v_contract from public.contracts where id=p_contract_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Contrato não encontrado.'; end if;
  if v_contract.status = 'archived' then return jsonb_build_object('contract', to_jsonb(v_contract)); end if;
  update public.contracts set status='archived', archived_at=now(), version=version+1, updated_at=now(), updated_by=auth.uid() where id=p_contract_id returning * into v_contract;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot) values(v_org,p_contract_id,v_contract.version,'archived',auth.uid(),jsonb_build_object('status','archived'));
  return jsonb_build_object('contract',to_jsonb(v_contract));
end;
$$;
revoke all on function public.archive_contract(uuid) from public;
grant execute on function public.archive_contract(uuid) to authenticated;

do $$ begin
  if to_regclass('public.projects') is not null and not exists (select 1 from pg_constraint where conname = 'projects_contract_fk') then
    alter table public.projects add constraint projects_contract_fk foreign key (contract_id) references public.contracts(id) on delete restrict;
  end if;
end $$;
