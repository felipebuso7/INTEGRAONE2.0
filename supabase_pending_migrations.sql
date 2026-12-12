-- Integral One V2 — pacote SQL manual de migrations não confirmadas remotamente.
-- Projeto alvo: Supabase IntegraOne. Confirmar o Project Reference antes da execução.
-- Este arquivo não é evidência de aplicação remota. Executar uma migration por vez.
-- Não contém DROP TABLE, TRUNCATE ou DELETE FROM.
begin;

-- MIGRATION 007: catálogo de serviços e histórico de preços
-- Dependências: 001, 002
-- Tabelas/entidades: service_categories, services, service_price_history
-- Policies/funções/índices: RLS e índices do catálogo
-- BEGIN 007_service_catalog.sql
-- Catálogo de serviços/LPU, isolado por organização e sem alteração destrutiva.

create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text not null,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  unique (organization_id, code)
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid references public.service_categories(id),
  code text not null,
  name text not null,
  description text,
  billing_unit text not null,
  periodicity text not null default 'one_time' check (periodicity in ('one_time','monthly','quarterly','semiannual','annual')),
  default_term_days integer not null default 1 check (default_term_days > 0),
  reference_price numeric(14,2) not null check (reference_price >= 0),
  minimum_price numeric(14,2) not null check (minimum_price >= 0),
  status text not null default 'active' check (status in ('active','inactive','archived')),
  valid_from date not null default current_date,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  unique (organization_id, code),
  check (valid_until is null or valid_until >= valid_from)
);

create table if not exists public.service_price_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  reference_price numeric(14,2) not null check (reference_price >= 0),
  minimum_price numeric(14,2) not null check (minimum_price >= 0),
  version integer not null default 1 check (version > 0),
  effective_from date not null,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now()
);

create index if not exists service_categories_org_idx on public.service_categories(organization_id, status);
create index if not exists services_org_idx on public.services(organization_id, status);
create index if not exists services_category_idx on public.services(category_id);
create index if not exists service_price_history_service_idx on public.service_price_history(service_id, effective_from desc);

alter table public.services add column if not exists periodicity text not null default 'one_time';
alter table public.services add column if not exists default_term_days integer not null default 1;
alter table public.service_price_history add column if not exists periodicity text not null default 'one_time';
alter table public.service_price_history add column if not exists version integer not null default 1;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='service_categories_id_organization_unique') then
    alter table public.service_categories add constraint service_categories_id_organization_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='services_id_organization_unique') then
    alter table public.services add constraint services_id_organization_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='service_category_same_org') then
    alter table public.services add constraint service_category_same_org foreign key (category_id, organization_id) references public.service_categories(id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='service_price_history_same_org') then
    alter table public.service_price_history add constraint service_price_history_same_org foreign key (service_id, organization_id) references public.services(id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname='service_price_history_service_version_unique') then
    alter table public.service_price_history add constraint service_price_history_service_version_unique unique (service_id, version);
  end if;
end $$;

alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.service_price_history enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_categories' and policyname='service_categories_member_read') then
    create policy service_categories_member_read on public.service_categories for select using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_categories' and policyname='service_categories_admin_insert') then
    create policy service_categories_admin_insert on public.service_categories for insert with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_categories' and policyname='service_categories_admin_update') then
    create policy service_categories_admin_update on public.service_categories for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='services' and policyname='services_member_read') then
    create policy services_member_read on public.services for select using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='services' and policyname='services_admin_insert') then
    create policy services_admin_insert on public.services for insert with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='services' and policyname='services_admin_update') then
    create policy services_admin_update on public.services for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_price_history' and policyname='service_price_history_member_read') then
    create policy service_price_history_member_read on public.service_price_history for select using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='service_price_history' and policyname='service_price_history_admin_write') then
    create policy service_price_history_admin_write on public.service_price_history for insert with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
  end if;
end $$;

alter policy service_categories_member_read on public.service_categories using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
alter policy service_categories_admin_update on public.service_categories using (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id()) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
alter policy services_member_read on public.services using (public.is_org_member(organization_id) and organization_id=public.active_org_id());
alter policy services_admin_update on public.services using (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id()) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
alter policy service_price_history_member_read on public.service_price_history using (public.is_org_member(organization_id) and organization_id=public.active_org_id());

-- END 007_service_catalog.sql

-- MIGRATION 008: contexto de organização ativa e guards de tenant
-- Dependências: 001, 002, 007
-- Tabelas/entidades: funções e guards de tenant
-- Policies/funções/índices: policies e funções de contexto
-- BEGIN 008_tenant_active_org_guards.sql
-- Corrige políticas permissivas que aceitavam associação a qualquer tenant ativo.
-- Não remove dados nem políticas; restringe leitura/alteração ao tenant ativo da sessão.

alter policy leads_read_scoped on public.leads using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager','viewer']) or assigned_to=auth.uid())
);
alter policy leads_update_scoped on public.leads using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
) with check (
  organization_id=public.active_org_id()
  and updated_by=auth.uid()
  and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
);
alter policy leads_delete_scoped on public.leads using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
);

alter policy activities_read_scoped on public.lead_activities using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager','viewer']) or responsible_user_id=auth.uid())
);
alter policy activities_update_scoped on public.lead_activities using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager']) or responsible_user_id=auth.uid())
) with check (organization_id=public.active_org_id() and updated_by=auth.uid());
alter policy activities_delete_scoped on public.lead_activities using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
);

alter policy transfers_read_scoped on public.lead_transfers using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
  and public.is_org_member(organization_id)
);

alter policy customers_read_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','viewer'])
);
alter policy customers_update_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
) with check (organization_id=public.active_org_id());
alter policy customer_contacts_read_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','viewer'])
);
alter policy customer_contacts_update_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
) with check (organization_id=public.active_org_id() and updated_by=auth.uid());

-- END 008_tenant_active_org_guards.sql

-- MIGRATION 009: guards de segurança e auditoria
-- Dependências: 001, 008
-- Tabelas/entidades: funções/policies de segurança
-- Policies/funções/índices: policies e auditoria
-- BEGIN 009_security_audit_guards.sql
-- Endurece políticas administrativas para que operações sobre membros,
-- organizações, perfis e auditoria respeitem o tenant ativo da sessão.
-- Não remove dados, tabelas ou políticas.

alter policy organizations_admin_update on public.organizations
  using (id=public.active_org_id() and public.has_org_role(id,array['admin']))
  with check (id=public.active_org_id() and public.has_org_role(id,array['admin']));

alter policy members_admin_insert on public.organization_members
  with check (
    organization_id=public.active_org_id()
    and (
      (public.has_org_role(organization_id, array['admin']) and public.is_org_member(organization_id))
      or (public.has_org_role(organization_id, array['manager']) and public.is_org_member(organization_id) and coalesce(profile_key, role_key) in ('commercial','operational','viewer'))
      or (public.is_org_creator(organization_id) and user_id=auth.uid() and coalesce(profile_key, role_key)='admin')
    )
  );

alter policy members_admin_update on public.organization_members
  using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']))
  with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']));

alter policy audit_member_read on public.audit_events
  using (organization_id is null or (organization_id=public.active_org_id() and public.is_org_member(organization_id)));

alter policy audit_insert_authenticated on public.audit_events
  with check (actor_user_id=auth.uid() and (organization_id is null or (organization_id=public.active_org_id() and public.is_org_member(organization_id))));

alter policy user_profiles_org_admin_read on public.user_profiles
  using (exists (select 1 from public.organization_members m where m.user_id=user_profiles.user_id and m.organization_id=public.active_org_id() and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager'])));

alter policy user_profiles_org_admin_update on public.user_profiles
  using (exists (select 1 from public.organization_members m where m.user_id=user_profiles.user_id and m.organization_id=public.active_org_id() and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager'])))
  with check (status in ('active','inactive'));

alter policy user_profiles_org_admin_insert on public.user_profiles
  with check (exists (select 1 from public.organization_members m where m.user_id=user_profiles.user_id and m.organization_id=public.active_org_id() and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager'])));

-- END 009_security_audit_guards.sql

-- MIGRATION 010: persistência atômica
-- Dependências: 003, 004, 007, 009
-- Tabelas/entidades: funções de conversão e persistência
-- Policies/funções/índices: funções e índices
-- BEGIN 010_atomic_persistence_guards.sql
-- Corrige operações que exigem atomicidade e validação server-side.
-- Não remove dados, tabelas ou policies.

create or replace function public.create_organization_for_current_user(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid := gen_random_uuid();
  v_slug text;
  v_org public.organizations%rowtype;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Nome da organização inválido.' using errcode='22023'; end if;
  v_slug := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || left(v_id::text, 8);
  insert into public.organizations(id,name,slug,created_by) values(v_id,trim(p_name),v_slug,auth.uid()) returning * into v_org;
  insert into public.organization_members(organization_id,user_id,role_key,profile_key,status) values(v_id,auth.uid(),'admin','admin','active');
  insert into public.user_active_organizations(user_id,organization_id) values(auth.uid(),v_id)
    on conflict (user_id) do update set organization_id=excluded.organization_id,updated_at=now();
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),v_id,'organization_created','{}'::jsonb);
  return jsonb_build_object('organization',to_jsonb(v_org));
end;
$$;
revoke all on function public.create_organization_for_current_user(text) from public;
grant execute on function public.create_organization_for_current_user(text) to authenticated;

create or replace function public.create_service_with_history(
  p_category_id uuid, p_code text, p_name text, p_description text, p_billing_unit text,
  p_periodicity text, p_default_term_days integer, p_reference_price numeric,
  p_minimum_price numeric, p_valid_from date, p_valid_until date
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_service public.services%rowtype;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager']) then raise exception 'Permissão insuficiente.' using errcode='42501'; end if;
  if p_minimum_price > p_reference_price then raise exception 'Preço abaixo do mínimo exige permissão.' using errcode='42501'; end if;
  if p_category_id is not null and not exists(select 1 from public.service_categories where id=p_category_id and organization_id=v_org and status<>'archived') then raise exception 'Categoria inválida.' using errcode='22023'; end if;
  insert into public.services(organization_id,category_id,code,name,description,billing_unit,periodicity,default_term_days,reference_price,minimum_price,valid_from,valid_until,created_by,updated_by)
    values(v_org,p_category_id,upper(trim(p_code)),trim(p_name),p_description,trim(p_billing_unit),p_periodicity,p_default_term_days,p_reference_price,p_minimum_price,coalesce(p_valid_from,current_date),p_valid_until,auth.uid(),auth.uid()) returning * into v_service;
  insert into public.service_price_history(organization_id,service_id,reference_price,minimum_price,periodicity,version,effective_from,changed_by)
    values(v_org,v_service.id,p_reference_price,p_minimum_price,p_periodicity,1,v_service.valid_from,auth.uid());
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;
revoke all on function public.create_service_with_history(uuid,text,text,text,text,text,integer,numeric,numeric,date,date) from public;
grant execute on function public.create_service_with_history(uuid,text,text,text,text,text,integer,numeric,numeric,date,date) to authenticated;

create or replace function public.update_service_with_history(
  p_service_id uuid, p_category_id uuid, p_code text, p_name text, p_description text,
  p_billing_unit text, p_periodicity text, p_default_term_days integer,
  p_reference_price numeric, p_minimum_price numeric, p_status text,
  p_valid_from date, p_valid_until date
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_service public.services%rowtype; v_version integer; v_old_reference numeric; v_old_minimum numeric; v_old_periodicity text;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager']) then raise exception 'Permissão insuficiente.' using errcode='42501'; end if;
  if p_minimum_price > p_reference_price then raise exception 'Preço abaixo do mínimo exige permissão.' using errcode='42501'; end if;
  select * into v_service from public.services where id=p_service_id and organization_id=v_org for update;
  if not found or v_service.status='archived' then raise exception 'Serviço não encontrado.' using errcode='P0002'; end if;
  v_old_reference := v_service.reference_price; v_old_minimum := v_service.minimum_price; v_old_periodicity := v_service.periodicity;
  if p_category_id is not null and not exists(select 1 from public.service_categories where id=p_category_id and organization_id=v_org and status<>'archived') then raise exception 'Categoria inválida.' using errcode='22023'; end if;
  update public.services set category_id=p_category_id,code=upper(trim(p_code)),name=trim(p_name),description=p_description,billing_unit=trim(p_billing_unit),periodicity=p_periodicity,default_term_days=p_default_term_days,reference_price=p_reference_price,minimum_price=p_minimum_price,status=p_status,valid_from=p_valid_from,valid_until=p_valid_until,updated_by=auth.uid(),updated_at=now() where id=p_service_id and organization_id=v_org returning * into v_service;
  if p_reference_price<>v_old_reference or p_minimum_price<>v_old_minimum or p_periodicity<>v_old_periodicity then
    select coalesce(max(version),0)+1 into v_version from public.service_price_history where service_id=p_service_id and organization_id=v_org;
    insert into public.service_price_history(organization_id,service_id,reference_price,minimum_price,periodicity,version,effective_from,changed_by)
      values(v_org,p_service_id,p_reference_price,p_minimum_price,p_periodicity,v_version,coalesce(p_valid_from,current_date),auth.uid());
  end if;
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;
revoke all on function public.update_service_with_history(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date) from public;
grant execute on function public.update_service_with_history(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date) to authenticated;

-- END 010_atomic_persistence_guards.sql

-- MIGRATION 011: proteção de escrita de auditoria
-- Dependências: 001, 009, 010
-- Tabelas/entidades: funções de auditoria
-- Policies/funções/índices: policies/guards
-- BEGIN 011_audit_write_guard.sql
-- Impede que clientes autenticados fabriquem eventos de auditoria diretamente.
-- A escrita passa por função controlada, com ator e tenant derivados da sessão.

create or replace function public.record_audit_event(
  p_event_type text,
  p_target_user_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id();
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  if p_event_type not in ('password_changed','organization_created','active_organization_changed','member_added','member_role_changed','member_status_changed','lead_converted_to_customer') then
    raise exception 'Evento de auditoria inválido.' using errcode='22023';
  end if;
  if v_org is null and p_event_type <> 'password_changed' then
    raise exception 'Organização ativa necessária.' using errcode='42501';
  end if;
  insert into public.audit_events(actor_user_id,organization_id,event_type,target_user_id,metadata_json)
    values(auth.uid(),v_org,p_event_type,p_target_user_id,coalesce(p_metadata,'{}'::jsonb));
end;
$$;
revoke all on function public.record_audit_event(text,uuid,jsonb) from public;
grant execute on function public.record_audit_event(text,uuid,jsonb) to authenticated;
revoke insert on public.audit_events from authenticated;

-- END 011_audit_write_guard.sql

-- MIGRATION 012: endurecimento de integridade
-- Dependências: 001-011
-- Tabelas/entidades: constraints e FKs compostas
-- Policies/funções/índices: policies e funções SECURITY DEFINER
-- BEGIN 012_integrity_hardening.sql
-- Incremental, non-destructive integrity hardening.
-- NOT VALID preserves existing rows while enforcing the relationship for new writes;
-- existing violations must be reported and remediated before VALIDATE CONSTRAINT.

create or replace function public.active_org_id()
returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select organization_id
  from public.user_active_organizations
  where user_id = auth.uid()
$$;

create or replace function public.is_org_member(target_org uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists(
    select 1
    from public.organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
      and m.status = 'active'
  )
$$;

create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists(
    select 1
    from public.organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and coalesce(m.profile_key, m.role_key) = any(allowed_roles)
  )
$$;

revoke all on function public.active_org_id() from public;
revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.has_org_role(uuid, text[]) from public;
grant execute on function public.active_org_id() to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_assignee_same_org') then
    alter table public.leads
      add constraint leads_assignee_same_org
      foreign key (organization_id, assigned_to)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'lead_activities_responsible_same_org') then
    alter table public.lead_activities
      add constraint lead_activities_responsible_same_org
      foreign key (organization_id, responsible_user_id)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'lead_transfers_target_same_org') then
    alter table public.lead_transfers
      add constraint lead_transfers_target_same_org
      foreign key (organization_id, target_user_id)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'lead_transfers_moved_by_same_org') then
    alter table public.lead_transfers
      add constraint lead_transfers_moved_by_same_org
      foreign key (organization_id, moved_by)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'customers_responsible_same_org') then
    alter table public.customers
      add constraint customers_responsible_same_org
      foreign key (organization_id, responsible_user_id)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
end $$;

-- END 012_integrity_hardening.sql

-- MIGRATION 013: cadastro mestre de normas
-- Dependências: 001, 008, 009
-- Tabelas/entidades: standards e hierarquia de templates
-- Policies/funções/índices: RLS e índices
-- BEGIN 013_standards_master.sql
-- Cadastro mestre de normas e templates ISO.
-- Não destrutiva: cria somente objetos inexistentes.

create table if not exists public.standards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete restrict,
  scope text not null default 'tenant' check (scope in ('global', 'tenant')),
  code text not null,
  name text not null,
  description text,
  version integer not null default 1 check (version > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standards_scope_org_check check ((scope = 'global' and organization_id is null) or (scope = 'tenant' and organization_id is not null)),
  constraint standards_id_scope_org_unique unique (id, scope, organization_id)
);

create unique index if not exists standards_global_code_unique on public.standards (lower(code)) where scope = 'global';
create unique index if not exists standards_tenant_code_unique on public.standards (organization_id, lower(code)) where scope = 'tenant';
create index if not exists standards_org_status_idx on public.standards (organization_id, status);

create table if not exists public.standard_phases (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_scope text not null,
  organization_id uuid,
  code text,
  name text not null,
  description text,
  sort_order integer not null default 1 check (sort_order > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)),
  default_responsible_user_id uuid,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint standard_phases_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_phases_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_phases_order_unique on public.standard_phases (standard_id, sort_order) where status <> 'archived';
create index if not exists standard_phases_parent_idx on public.standard_phases (standard_id, sort_order);

create table if not exists public.standard_clauses (
  id uuid primary key default gen_random_uuid(),
  standard_id uuid not null,
  standard_scope text not null,
  organization_id uuid,
  phase_id uuid not null,
  code text,
  title text not null,
  description text,
  sort_order integer not null default 1 check (sort_order > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)),
  default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_clauses_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_clauses_phase_fk foreign key (phase_id) references public.standard_phases(id) on delete cascade,
  constraint standard_clauses_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_clauses_order_unique on public.standard_clauses (phase_id, sort_order) where status <> 'archived';
create index if not exists standard_clauses_parent_idx on public.standard_clauses (phase_id, sort_order);

create table if not exists public.standard_requirements (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  clause_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_requirements_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_requirements_clause_fk foreign key (clause_id) references public.standard_clauses(id) on delete cascade,
  constraint standard_requirements_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_requirements_order_unique on public.standard_requirements (clause_id, sort_order) where status <> 'archived';
create index if not exists standard_requirements_parent_idx on public.standard_requirements (clause_id, sort_order);

create table if not exists public.standard_items (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  requirement_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_items_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_items_requirement_fk foreign key (requirement_id) references public.standard_requirements(id) on delete cascade,
  constraint standard_items_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_items_order_unique on public.standard_items (requirement_id, sort_order) where status <> 'archived';
create index if not exists standard_items_parent_idx on public.standard_items (requirement_id, sort_order);

create table if not exists public.standard_template_tasks (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  item_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_template_tasks_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_template_tasks_item_fk foreign key (item_id) references public.standard_items(id) on delete cascade,
  constraint standard_template_tasks_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_template_tasks_order_unique on public.standard_template_tasks (item_id, sort_order) where status <> 'archived';
create index if not exists standard_template_tasks_parent_idx on public.standard_template_tasks (item_id, sort_order);

create table if not exists public.standard_expected_documents (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null, standard_scope text not null, organization_id uuid,
  item_id uuid not null, code text, title text not null, description text,
  sort_order integer not null default 1 check (sort_order > 0), status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  default_deadline_days integer check (default_deadline_days is null or (default_deadline_days >= 0 and default_deadline_days <= 3650)), default_responsible_user_id uuid,
  created_by uuid references auth.users(id), updated_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint standard_expected_documents_parent_fk foreign key (standard_id, standard_scope, organization_id) references public.standards(id, scope, organization_id) match simple on delete cascade,
  constraint standard_expected_documents_item_fk foreign key (item_id) references public.standard_items(id) on delete cascade,
  constraint standard_expected_documents_id_scope_org_unique unique (id, standard_scope, organization_id)
);
create unique index if not exists standard_expected_documents_order_unique on public.standard_expected_documents (item_id, sort_order) where status <> 'archived';
create index if not exists standard_expected_documents_parent_idx on public.standard_expected_documents (item_id, sort_order);

create table if not exists public.standard_change_history (
  id uuid primary key default gen_random_uuid(), standard_id uuid not null references public.standards(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete restrict, entity_type text not null, entity_id uuid not null,
  action text not null check (action in ('created', 'updated', 'archived', 'reordered')),
  version integer not null, changed_by uuid references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null
);
create index if not exists standard_change_history_standard_idx on public.standard_change_history (standard_id, changed_at desc);

create unique index if not exists standard_clauses_code_unique on public.standard_clauses (phase_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_requirements_code_unique on public.standard_requirements (clause_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_items_code_unique on public.standard_items (requirement_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_template_tasks_code_unique on public.standard_template_tasks (item_id, lower(code)) where code is not null and status <> 'archived';
create unique index if not exists standard_expected_documents_code_unique on public.standard_expected_documents (item_id, lower(code)) where code is not null and status <> 'archived';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'standard_clauses_phase_scope_fk') then
    alter table public.standard_clauses add constraint standard_clauses_phase_scope_fk foreign key (phase_id, standard_scope, organization_id) references public.standard_phases(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_requirements_clause_scope_fk') then
    alter table public.standard_requirements add constraint standard_requirements_clause_scope_fk foreign key (clause_id, standard_scope, organization_id) references public.standard_clauses(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_items_requirement_scope_fk') then
    alter table public.standard_items add constraint standard_items_requirement_scope_fk foreign key (requirement_id, standard_scope, organization_id) references public.standard_requirements(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_item_scope_fk') then
    alter table public.standard_template_tasks add constraint standard_template_tasks_item_scope_fk foreign key (item_id, standard_scope, organization_id) references public.standard_items(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_expected_documents_item_scope_fk') then
    alter table public.standard_expected_documents add constraint standard_expected_documents_item_scope_fk foreign key (item_id, standard_scope, organization_id) references public.standard_items(id, standard_scope, organization_id) match simple on delete cascade;
  end if;
end $$;

create or replace function public.record_standard_change(
  p_standard_id uuid,
  p_organization_id uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_action text,
  p_version integer,
  p_snapshot jsonb
) returns public.standard_change_history
language plpgsql security definer set search_path = public, pg_temp
as $$
declare result public.standard_change_history;
begin
  if auth.uid() is null or p_organization_id is null or p_organization_id <> public.active_org_id() or not public.has_org_role(p_organization_id, array['admin']) then
    raise exception using errcode = '42501', message = 'Sem permissão para registrar alteração de norma';
  end if;
  if not exists (select 1 from public.standards s where s.id = p_standard_id and s.organization_id = p_organization_id and s.scope = 'tenant') then
    raise exception using errcode = '42504', message = 'Norma não encontrada';
  end if;
  insert into public.standard_change_history (standard_id, organization_id, entity_type, entity_id, action, version, changed_by, snapshot)
  values (p_standard_id, p_organization_id, p_entity_type, p_entity_id, p_action, p_version, auth.uid(), coalesce(p_snapshot, '{}'::jsonb))
  returning * into result;
  return result;
end;
$$;
revoke all on function public.record_standard_change(uuid, uuid, text, uuid, text, integer, jsonb) from public;
grant execute on function public.record_standard_change(uuid, uuid, text, uuid, text, integer, jsonb) to authenticated;

alter table public.standard_phases enable row level security;
alter table public.standard_clauses enable row level security;
alter table public.standard_requirements enable row level security;
alter table public.standard_items enable row level security;
alter table public.standard_template_tasks enable row level security;
alter table public.standard_expected_documents enable row level security;
alter table public.standard_change_history enable row level security;

drop policy if exists standards_read on public.standards;
create policy standards_read on public.standards for select to authenticated using (scope = 'global' or organization_id = public.active_org_id());
drop policy if exists standards_write on public.standards;
create policy standards_write on public.standards for insert to authenticated with check (scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin']));
drop policy if exists standards_update on public.standards;
create policy standards_update on public.standards for update to authenticated using (scope = 'tenant' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin'])) with check (scope = 'tenant' and organization_id = public.active_org_id());

do $$ declare t text; begin
  foreach t in array array['standard_phases','standard_clauses','standard_requirements','standard_items','standard_template_tasks','standard_expected_documents'] loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select to authenticated using (standard_scope = ''global'' or organization_id = public.active_org_id())', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all to authenticated using (standard_scope = ''tenant'' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin''])) with check (standard_scope = ''tenant'' and organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'']))', t, t);
  end loop;
end $$;

drop policy if exists standard_change_history_read on public.standard_change_history;
create policy standard_change_history_read on public.standard_change_history for select to authenticated using (organization_id = public.active_org_id());


-- END 013_standards_master.sql

-- MIGRATION 014: projetos, equipes e tarefas
-- Dependências: 001, 003, 007, 013
-- Tabelas/entidades: projects, project_tasks e equipes
-- Policies/funções/índices: RLS, FKs e índices
-- BEGIN 014_projects_tasks.sql
-- Projetos, equipes e tarefas. Não destrutiva.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check (length(trim(name)) >= 2),
  description text,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint teams_id_org_unique unique (id, organization_id),
  constraint teams_org_name_unique unique (organization_id, name)
);
create index if not exists teams_org_status_idx on public.teams(organization_id, status);

create table if not exists public.team_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  team_id uuid not null,
  user_id uuid not null,
  status text not null default 'active' check (status in ('active','inactive')),
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (team_id, user_id),
  constraint team_members_team_org_fk foreign key (team_id, organization_id) references public.teams(id, organization_id) on delete cascade,
  constraint team_members_user_org_fk foreign key (organization_id, user_id) references public.organization_members(organization_id, user_id) on delete cascade
);
create index if not exists team_members_org_user_idx on public.team_members(organization_id, user_id);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  client_id uuid not null,
  contract_id uuid,
  team_id uuid,
  name text not null check (length(trim(name)) >= 2),
  description text,
  responsible_user_id uuid not null,
  status text not null default 'planned' check (status in ('planned','in_progress','blocked','completed','cancelled','archived')),
  start_date date,
  due_date date,
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint projects_id_org_unique unique (id, organization_id),
  constraint projects_dates_check check (due_date is null or start_date is null or due_date >= start_date),
  constraint projects_client_org_fk foreign key (client_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint projects_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint projects_team_org_fk foreign key (team_id, organization_id) references public.teams(id, organization_id) on delete restrict
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'projects_id_org_unique') then
    alter table public.projects add constraint projects_id_org_unique unique (id, organization_id);
  end if;
end $$;
create index if not exists projects_org_status_idx on public.projects(organization_id, status);
create index if not exists projects_org_client_idx on public.projects(organization_id, client_id);
create index if not exists projects_org_responsible_idx on public.projects(organization_id, responsible_user_id);

-- Contratos são opcionais até a tabela de contratos existir; quando existir, a FK é adicionada sem alterar dados.
do $$ begin
  if to_regclass('public.contracts') is not null and not exists (select 1 from pg_constraint where conname = 'projects_contract_fk') then
    alter table public.projects add constraint projects_contract_fk foreign key (contract_id) references public.contracts(id) on delete restrict;
  end if;
end $$;

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (length(trim(title)) >= 2),
  description text,
  responsible_user_id uuid not null,
  due_date date,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  completed_at timestamptz,
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint project_tasks_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint project_tasks_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint project_tasks_done_date_check check ((status = 'done' and completed_at is not null) or status <> 'done')
);
create index if not exists project_tasks_project_status_idx on public.project_tasks(project_id, status);
create index if not exists project_tasks_org_responsible_idx on public.project_tasks(organization_id, responsible_user_id);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_tasks enable row level security;

drop policy if exists teams_read_scoped on public.teams;
create policy teams_read_scoped on public.teams for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists teams_write_scoped on public.teams;
create policy teams_write_scoped on public.teams for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));

drop policy if exists team_members_read_scoped on public.team_members;
create policy team_members_read_scoped on public.team_members for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists team_members_write_scoped on public.team_members;
create policy team_members_write_scoped on public.team_members for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));

drop policy if exists projects_read_scoped on public.projects;
create policy projects_read_scoped on public.projects for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists projects_write_scoped on public.projects;
create policy projects_write_scoped on public.projects for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));

drop policy if exists project_tasks_read_scoped on public.project_tasks;
create policy project_tasks_read_scoped on public.project_tasks for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists project_tasks_write_scoped on public.project_tasks;
create policy project_tasks_write_scoped on public.project_tasks for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));

-- END 014_projects_tasks.sql

-- MIGRATION 015: políticas comerciais de clientes e contatos
-- Dependências: 003, 004, 008, 009
-- Tabelas/entidades: policies comerciais
-- Policies/funções/índices: RLS e funções
-- BEGIN 015_crm_commercial_customer_policy.sql
-- Alinha a autorização comercial do backend ao RLS do CRM.
-- Não destrutiva: somente substitui a expressão das policies existentes.

alter policy customers_read_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','commercial','viewer'])
);

alter policy customers_insert_scoped on public.customers with check (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
  and converted_by=auth.uid()
);

alter policy customers_update_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
) with check (organization_id=public.active_org_id());

alter policy customer_contacts_read_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','commercial','viewer'])
);

alter policy customer_contacts_insert_scoped on public.customer_contacts with check (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
  and created_by=auth.uid()
  and updated_by=auth.uid()
);

alter policy customer_contacts_update_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
) with check (organization_id=public.active_org_id() and updated_by=auth.uid());

-- END 015_crm_commercial_customer_policy.sql

-- MIGRATION 016: implantações ISO versionadas
-- Dependências: 013, 014
-- Tabelas/entidades: implementations e cópia hierárquica
-- Policies/funções/índices: RLS, FKs e índices
-- BEGIN 016_iso_implementations.sql
-- Implantação ISO: cópia versionada de norma para cliente/projeto.
-- Não destrutiva. Requer migrations 013 (normas) e 014 (projetos).

create table if not exists public.implementations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null,
  project_id uuid,
  source_standard_id uuid not null,
  source_standard_scope text not null check (source_standard_scope in ('global','tenant')),
  source_standard_version integer not null check (source_standard_version > 0),
  name text not null check (length(trim(name)) >= 2),
  status text not null default 'pending' check (status in ('pending','in_progress','blocked','waiting_customer','completed','cancelled')),
  responsible_user_id uuid not null,
  start_date date,
  due_date date,
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  constraint implementations_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint implementations_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementations_dates_check check (due_date is null or start_date is null or due_date >= start_date),
  constraint implementations_id_org_unique unique (id, organization_id)
);
create index if not exists implementations_org_status_idx on public.implementations(organization_id, status);
create index if not exists implementations_org_customer_idx on public.implementations(organization_id, customer_id);
create index if not exists implementations_org_project_idx on public.implementations(organization_id, project_id);

do $$ begin
  if to_regclass('public.projects') is not null and not exists (select 1 from pg_constraint where conname = 'implementations_project_org_fk') then
    alter table public.implementations add constraint implementations_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict;
  end if;
end $$;

create table if not exists public.implementation_phases (
  id uuid primary key default gen_random_uuid(), implementation_id uuid not null, organization_id uuid not null,
  source_phase_id uuid, name text not null, description text, sort_order integer not null, status text not null default 'active',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint implementation_phases_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_phases_order_unique unique (implementation_id, sort_order)
);
create table if not exists public.implementation_clauses (
  id uuid primary key default gen_random_uuid(), implementation_id uuid not null, organization_id uuid not null, phase_id uuid not null,
  source_clause_id uuid, code text, title text not null, description text, sort_order integer not null, status text not null default 'active',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint implementation_clauses_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_clauses_phase_fk foreign key (phase_id) references public.implementation_phases(id) on delete cascade,
  constraint implementation_clauses_order_unique unique (phase_id, sort_order)
);
create table if not exists public.implementation_requirements (
  id uuid primary key default gen_random_uuid(), implementation_id uuid not null, organization_id uuid not null, clause_id uuid not null,
  source_requirement_id uuid, code text, title text not null, description text, sort_order integer not null, status text not null default 'active',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint implementation_requirements_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_requirements_clause_fk foreign key (clause_id) references public.implementation_clauses(id) on delete cascade,
  constraint implementation_requirements_order_unique unique (clause_id, sort_order)
);
create table if not exists public.implementation_items (
  id uuid primary key default gen_random_uuid(), implementation_id uuid not null, organization_id uuid not null, requirement_id uuid not null,
  source_item_id uuid, code text, title text not null, description text, sort_order integer not null, status text not null default 'active',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint implementation_items_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_items_requirement_fk foreign key (requirement_id) references public.implementation_requirements(id) on delete cascade,
  constraint implementation_items_order_unique unique (requirement_id, sort_order)
);

create table if not exists public.implementation_tasks (
  id uuid primary key default gen_random_uuid(), implementation_id uuid not null, organization_id uuid not null, item_id uuid not null,
  source_task_id uuid, title text not null, description text, responsible_user_id uuid, due_date date,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  completed_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint implementation_tasks_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_tasks_item_fk foreign key (item_id) references public.implementation_items(id) on delete cascade,
  constraint implementation_tasks_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_tasks_done_check check ((status = 'done' and completed_at is not null) or status <> 'done')
);
create index if not exists implementation_tasks_progress_idx on public.implementation_tasks(implementation_id, status);

create table if not exists public.implementation_documents (
  id uuid primary key default gen_random_uuid(), implementation_id uuid not null, organization_id uuid not null, item_id uuid not null,
  source_document_id uuid, title text not null, description text, responsible_user_id uuid, due_date date,
  status text not null default 'pending' check (status in ('pending','received','approved','rejected','cancelled')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint implementation_documents_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_documents_item_fk foreign key (item_id) references public.implementation_items(id) on delete cascade,
  constraint implementation_documents_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict
);

alter table public.implementations enable row level security;
alter table public.implementation_phases enable row level security;
alter table public.implementation_clauses enable row level security;
alter table public.implementation_requirements enable row level security;
alter table public.implementation_items enable row level security;
alter table public.implementation_tasks enable row level security;
alter table public.implementation_documents enable row level security;

do $$ declare t text; begin
  foreach t in array array['implementations','implementation_phases','implementation_clauses','implementation_requirements','implementation_items','implementation_tasks','implementation_documents'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

create or replace function public.create_implementation_from_standard(
  p_customer_id uuid, p_project_id uuid, p_standard_id uuid, p_name text, p_responsible_user_id uuid,
  p_start_date date, p_due_date date
) returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_standard public.standards%rowtype; v_impl public.implementations%rowtype;
  v_phase public.standard_phases%rowtype; v_clause public.standard_clauses%rowtype; v_req public.standard_requirements%rowtype; v_item public.standard_items%rowtype; v_task public.standard_template_tasks%rowtype; v_doc public.standard_expected_documents%rowtype;
  v_phase_copy uuid; v_clause_copy uuid; v_req_copy uuid; v_item_copy uuid; v_responsible uuid;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then raise exception using errcode='42501', message='Permissão insuficiente.'; end if;
  if not exists (select 1 from public.customers where id=p_customer_id and organization_id=v_org and status <> 'archived') then raise exception using errcode='P0002', message='Cliente não encontrado.'; end if;
  if p_project_id is not null and not exists (select 1 from public.projects where id=p_project_id and organization_id=v_org and client_id=p_customer_id and status <> 'archived') then raise exception using errcode='P0002', message='Projeto não encontrado para o cliente.'; end if;
  if not exists (select 1 from public.organization_members where organization_id=v_org and user_id=p_responsible_user_id and status='active') then raise exception using errcode='22023', message='Responsável inválido.'; end if;
  select * into v_standard from public.standards where id=p_standard_id and (scope='global' or (scope='tenant' and organization_id=v_org)) and status='active';
  if not found then raise exception using errcode='P0002', message='Norma não encontrada.'; end if;
  insert into public.implementations (organization_id,customer_id,project_id,source_standard_id,source_standard_scope,source_standard_version,name,responsible_user_id,start_date,due_date,created_by,updated_by)
  values (v_org,p_customer_id,p_project_id,v_standard.id,v_standard.scope,v_standard.version,trim(p_name),p_responsible_user_id,p_start_date,p_due_date,auth.uid(),auth.uid()) returning * into v_impl;
  for v_phase in select * from public.standard_phases where standard_id=v_standard.id and standard_scope=v_standard.scope and organization_id is not distinct from v_standard.organization_id and status <> 'archived' order by sort_order loop
    insert into public.implementation_phases(implementation_id,organization_id,source_phase_id,name,description,sort_order) values(v_impl.id,v_org,v_phase.id,v_phase.name,v_phase.description,v_phase.sort_order) returning id into v_phase_copy;
    for v_clause in select * from public.standard_clauses where phase_id=v_phase.id and status <> 'archived' order by sort_order loop
      insert into public.implementation_clauses(implementation_id,organization_id,phase_id,source_clause_id,code,title,description,sort_order) values(v_impl.id,v_org,v_phase_copy,v_clause.id,v_clause.code,v_clause.title,v_clause.description,v_clause.sort_order) returning id into v_clause_copy;
      for v_req in select * from public.standard_requirements where clause_id=v_clause.id and status <> 'archived' order by sort_order loop
        insert into public.implementation_requirements(implementation_id,organization_id,clause_id,source_requirement_id,code,title,description,sort_order) values(v_impl.id,v_org,v_clause_copy,v_req.id,v_req.code,v_req.title,v_req.description,v_req.sort_order) returning id into v_req_copy;
        for v_item in select * from public.standard_items where requirement_id=v_req.id and status <> 'archived' order by sort_order loop
          insert into public.implementation_items(implementation_id,organization_id,requirement_id,source_item_id,code,title,description,sort_order) values(v_impl.id,v_org,v_req_copy,v_item.id,v_item.code,v_item.title,v_item.description,v_item.sort_order) returning id into v_item_copy;
          for v_task in select * from public.standard_template_tasks where item_id=v_item.id and status <> 'archived' order by sort_order loop
            v_responsible := case when v_task.default_responsible_user_id is not null and exists(select 1 from public.organization_members where organization_id=v_org and user_id=v_task.default_responsible_user_id and status='active') then v_task.default_responsible_user_id else null end;
            insert into public.implementation_tasks(implementation_id,organization_id,item_id,source_task_id,title,description,responsible_user_id,due_date) values(v_impl.id,v_org,v_item_copy,v_task.id,v_task.title,v_task.description,v_responsible,case when v_task.default_deadline_days is null then null else coalesce(p_start_date,current_date)+v_task.default_deadline_days end);
          end loop;
          for v_doc in select * from public.standard_expected_documents where item_id=v_item.id and status <> 'archived' order by sort_order loop
            v_responsible := case when v_doc.default_responsible_user_id is not null and exists(select 1 from public.organization_members where organization_id=v_org and user_id=v_doc.default_responsible_user_id and status='active') then v_doc.default_responsible_user_id else null end;
            insert into public.implementation_documents(implementation_id,organization_id,item_id,source_document_id,title,description,responsible_user_id,due_date) values(v_impl.id,v_org,v_item_copy,v_doc.id,v_doc.title,v_doc.description,v_responsible,case when v_doc.default_deadline_days is null then null else coalesce(p_start_date,current_date)+v_doc.default_deadline_days end);
          end loop;
        end loop;
      end loop;
    end loop;
  end loop;
  return v_impl;
end;
$$;
revoke all on function public.create_implementation_from_standard(uuid,uuid,uuid,text,uuid,date,date) from public;
grant execute on function public.create_implementation_from_standard(uuid,uuid,uuid,text,uuid,date,date) to authenticated;

-- END 016_iso_implementations.sql

-- MIGRATION 017: contratos básicos e itens LPU
-- Dependências: 003, 007, 014
-- Tabelas/entidades: contracts, contract_items e histórico
-- Policies/funções/índices: RLS, FKs, constraints e índices
-- BEGIN 017_basic_contracts.sql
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

-- END 017_basic_contracts.sql

-- MIGRATION 018: RLS da hierarquia de normas
-- Dependências: 013
-- Tabelas/entidades: policies das tabelas de normas
-- Policies/funções/índices: RLS
-- BEGIN 018_enable_standards_rls.sql
-- Integral One V2 — correção P0: habilitar RLS na tabela mestre de normas.
-- Não remove dados, policies ou estruturas existentes.

alter table if exists public.standards enable row level security;

-- END 018_enable_standards_rls.sql

-- MIGRATION 019: modelos de execução de serviços
-- Dependências: 001, 007, 017
-- Tabelas/entidades: service_execution_models e históricos; colunas em services/contract_items/projects
-- Policies/funções/índices: funções, triggers, RLS e índices
-- BEGIN 019_service_execution_models.sql
-- Modelos de execução dos serviços. Não destrutiva.
-- Requer migrations 001, 007 e 017.

create table if not exists public.service_execution_models (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null check (code in ('IMPLANTACAO_ISO','TREINAMENTO','ALOCACAO_PROFISSIONAL','OPERACAO_RECORRENTE','SERVICO_AVULSO')),
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  unique (organization_id, code),
  unique (id, organization_id)
);

create table if not exists public.service_execution_model_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  execution_model_id uuid not null,
  code text not null,
  action text not null check (action in ('created','updated','activated','archived')),
  version integer not null check (version > 0),
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  snapshot jsonb not null default '{}'::jsonb,
  constraint service_execution_model_history_org_fk foreign key (execution_model_id, organization_id) references public.service_execution_models(id, organization_id) on delete cascade
);

create table if not exists public.service_execution_assignment_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  service_id uuid not null,
  previous_model_code text,
  model_code text not null,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint service_execution_assignment_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete cascade
);

alter table public.services add column if not exists execution_model_code text not null default 'SERVICO_AVULSO';
alter table public.contract_items add column if not exists execution_model_code text not null default 'SERVICO_AVULSO';
alter table public.projects add column if not exists execution_model_code text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'contract_items_execution_model_code_check') then
    alter table public.contract_items add constraint contract_items_execution_model_code_check check (execution_model_code in ('IMPLANTACAO_ISO','TREINAMENTO','ALOCACAO_PROFISSIONAL','OPERACAO_RECORRENTE','SERVICO_AVULSO'));
  end if;
end $$;

create index if not exists service_execution_models_org_status_idx on public.service_execution_models(organization_id, status);
create index if not exists service_execution_model_history_model_idx on public.service_execution_model_history(organization_id, execution_model_id, changed_at desc);
create index if not exists service_execution_assignment_history_service_idx on public.service_execution_assignment_history(organization_id, service_id, changed_at desc);
create index if not exists services_execution_model_idx on public.services(organization_id, execution_model_code);
create index if not exists contract_items_execution_model_idx on public.contract_items(organization_id, execution_model_code);

insert into public.service_execution_models (organization_id, code, name, description, created_by, updated_by)
select o.id, v.code, v.name, v.description, o.created_by, o.created_by
from public.organizations o
cross join (values
  ('IMPLANTACAO_ISO','Implantação ISO','Execução estruturada por norma, tarefas e evidências.'),
  ('TREINAMENTO','Treinamento','Execução por agenda, participantes, presença e evidências.'),
  ('ALOCACAO_PROFISSIONAL','Alocação profissional','Execução por profissional, período e capacidade contratada.'),
  ('OPERACAO_RECORRENTE','Operação recorrente','Execução contínua com ritos, agenda e indicadores.'),
  ('SERVICO_AVULSO','Serviço avulso','Execução pontual vinculada ao escopo contratado.')
) as v(code,name,description)
on conflict (organization_id, code) do nothing;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'services_execution_model_org_fk') then
    alter table public.services add constraint services_execution_model_org_fk foreign key (organization_id, execution_model_code) references public.service_execution_models(organization_id, code);
  end if;
end $$;

create or replace function public.ensure_default_execution_models()
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_user uuid := auth.uid();
begin
  if v_user is null or v_org is null or not public.is_org_member(v_org) then raise exception using errcode='42501', message='Organização ativa inválida.'; end if;
  insert into public.service_execution_models (organization_id, code, name, description, created_by, updated_by)
  select v_org, v.code, v.name, v.description, v_user, v_user
  from (values
    ('IMPLANTACAO_ISO','Implantação ISO','Execução estruturada por norma, tarefas e evidências.'),
    ('TREINAMENTO','Treinamento','Execução por agenda, participantes, presença e evidências.'),
    ('ALOCACAO_PROFISSIONAL','Alocação profissional','Execução por profissional, período e capacidade contratada.'),
    ('OPERACAO_RECORRENTE','Operação recorrente','Execução contínua com ritos, agenda e indicadores.'),
    ('SERVICO_AVULSO','Serviço avulso','Execução pontual vinculada ao escopo contratado.')
  ) as v(code,name,description) on conflict (organization_id, code) do nothing;
end;
$$;
revoke all on function public.ensure_default_execution_models() from public;
grant execute on function public.ensure_default_execution_models() to authenticated;

create or replace function public.validate_service_execution_model()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.service_execution_models m where m.organization_id = new.organization_id and m.code = new.execution_model_code and m.status = 'active') then
    raise exception using errcode='23503', message='Modelo de execução inválido ou inativo.';
  end if;
  return new;
end;
$$;
drop trigger if exists services_execution_model_validate on public.services;
create trigger services_execution_model_validate before insert or update of organization_id, execution_model_code on public.services for each row execute function public.validate_service_execution_model();

create or replace function public.snapshot_contract_item_execution_model()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  select s.execution_model_code into new.execution_model_code from public.services s where s.id = new.service_id and s.organization_id = new.organization_id;
  if new.execution_model_code is null then raise exception using errcode='23503', message='Serviço sem modelo de execução válido.'; end if;
  return new;
end;
$$;
drop trigger if exists contract_items_execution_model_snapshot on public.contract_items;
create trigger contract_items_execution_model_snapshot before insert or update of service_id, organization_id on public.contract_items for each row execute function public.snapshot_contract_item_execution_model();

create or replace function public.record_service_execution_assignment()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' or new.execution_model_code is distinct from old.execution_model_code then
    insert into public.service_execution_assignment_history(organization_id, service_id, previous_model_code, model_code, changed_by)
    values(new.organization_id, new.id, case when tg_op = 'INSERT' then null else old.execution_model_code end, new.execution_model_code, coalesce(auth.uid(), new.updated_by));
  end if;
  return new;
end;
$$;
drop trigger if exists services_execution_assignment_history on public.services;
create trigger services_execution_assignment_history after insert or update of execution_model_code on public.services for each row execute function public.record_service_execution_assignment();

alter table public.service_execution_models enable row level security;
alter table public.service_execution_model_history enable row level security;
alter table public.service_execution_assignment_history enable row level security;

drop policy if exists service_execution_models_member_read on public.service_execution_models;
create policy service_execution_models_member_read on public.service_execution_models for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists service_execution_models_admin_write on public.service_execution_models;
create policy service_execution_models_admin_write on public.service_execution_models for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager']));
drop policy if exists service_execution_model_history_member_read on public.service_execution_model_history;
create policy service_execution_model_history_member_read on public.service_execution_model_history for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists service_execution_assignment_history_member_read on public.service_execution_assignment_history;
create policy service_execution_assignment_history_member_read on public.service_execution_assignment_history for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));

create or replace function public.record_service_execution_model_history()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.service_execution_model_history(organization_id, execution_model_id, code, action, version, changed_by, snapshot)
  values(new.organization_id, new.id, new.code, case when tg_op = 'INSERT' then 'created' when new.status = 'archived' then 'archived' when old.status <> 'active' and new.status = 'active' then 'activated' else 'updated' end, new.version, coalesce(auth.uid(), new.updated_by), to_jsonb(new));
  return new;
end;
$$;
drop trigger if exists service_execution_models_history on public.service_execution_models;
create trigger service_execution_models_history after insert or update on public.service_execution_models for each row execute function public.record_service_execution_model_history();

-- END 019_service_execution_models.sql

-- MIGRATION 020: treinamentos, turmas, participantes e evidências
-- Dependências: 014, 017, 019
-- Tabelas/entidades: trainings, training_classes, training_participants, training_materials, training_evidences, training_certificates
-- Policies/funções/índices: RLS, FKs e índices
-- BEGIN 020_trainings.sql
-- Treinamentos, turmas, participantes, materiais, evidências e certificados.
-- Requer migrations 014, 017 e 019. Não destrutiva.

create table if not exists public.trainings (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_id uuid not null, service_id uuid not null, project_id uuid,
  execution_model_code text not null default 'TREINAMENTO' check (execution_model_code = 'TREINAMENTO'),
  name text not null, description text, instructor_user_id uuid not null, status text not null default 'draft' check (status in ('draft','scheduled','in_progress','completed','cancelled')),
  start_at timestamptz, end_at timestamptz, duration_hours numeric(10,2) check (duration_hours is null or duration_hours >= 0), location text, meeting_url text,
  measurement_mode text not null default 'class' check (measurement_mode in ('class','participant','hour')),
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), cancelled_at timestamptz,
  constraint trainings_id_org_unique unique (id, organization_id),
  constraint trainings_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint trainings_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint trainings_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint trainings_instructor_org_fk foreign key (organization_id, instructor_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint trainings_dates_check check (end_at is null or start_at is null or end_at >= start_at)
);

create table if not exists public.training_classes (
  id uuid primary key default gen_random_uuid(), training_id uuid not null, organization_id uuid not null, code text not null, scheduled_at timestamptz not null, duration_hours numeric(10,2) not null check (duration_hours > 0), status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed','cancelled')), instructor_user_id uuid not null, capacity integer check (capacity is null or capacity > 0), notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint training_classes_id_org_unique unique (id, organization_id),
  constraint training_classes_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade,
  constraint training_classes_instructor_org_fk foreign key (organization_id, instructor_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint training_classes_code_unique unique (organization_id, training_id, code)
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'training_classes_id_org_unique' and conrelid = 'public.training_classes'::regclass) then
    alter table public.training_classes add constraint training_classes_id_org_unique unique (id, organization_id);
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'customer_contacts_id_org_unique' and conrelid = 'public.customer_contacts'::regclass) then
    alter table public.customer_contacts add constraint customer_contacts_id_org_unique unique (id, organization_id);
  end if;
end $$;

create table if not exists public.training_participants (
  id uuid primary key default gen_random_uuid(), class_id uuid not null, organization_id uuid not null, customer_id uuid, contact_id uuid, participant_user_id uuid, name text not null, email text, attendance_status text not null default 'pending' check (attendance_status in ('pending','present','absent','excused')), attended_hours numeric(10,2) not null default 0 check (attended_hours >= 0), certificate_status text not null default 'not_applicable' check (certificate_status in ('not_applicable','pending','issued','cancelled')), notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint training_participants_id_org_unique unique (id, organization_id),
  constraint training_participants_class_org_fk foreign key (class_id, organization_id) references public.training_classes(id, organization_id) on delete cascade,
  constraint training_participants_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint training_participants_contact_org_fk foreign key (contact_id, organization_id) references public.customer_contacts(id, organization_id) on delete restrict,
  constraint training_participants_user_org_fk foreign key (participant_user_id, organization_id) references public.organization_members(organization_id, user_id) on delete restrict
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'training_participants_id_org_unique' and conrelid = 'public.training_participants'::regclass) then
    alter table public.training_participants add constraint training_participants_id_org_unique unique (id, organization_id);
  end if;
end $$;

create table if not exists public.training_materials (
  id uuid primary key default gen_random_uuid(), training_id uuid not null, organization_id uuid not null, title text not null, description text, resource_url text, status text not null default 'active' check (status in ('active','archived')), created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), constraint training_materials_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade
);

create table if not exists public.training_evidences (
  id uuid primary key default gen_random_uuid(), training_id uuid not null, class_id uuid, participant_id uuid, organization_id uuid not null, evidence_type text not null, title text not null, storage_path text, external_url text, captured_at timestamptz not null default now(), created_by uuid not null references auth.users(id), constraint training_evidences_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade, constraint training_evidences_class_org_fk foreign key (class_id, organization_id) references public.training_classes(id, organization_id) on delete cascade, constraint training_evidences_participant_org_fk foreign key (participant_id, organization_id) references public.training_participants(id, organization_id) on delete cascade
);

create table if not exists public.training_certificates (
  id uuid primary key default gen_random_uuid(), participant_id uuid not null, class_id uuid not null, organization_id uuid not null, certificate_number text not null, issued_at timestamptz not null default now(), status text not null default 'issued' check (status in ('issued','cancelled')), created_by uuid not null references auth.users(id), constraint training_certificates_participant_org_fk foreign key (participant_id, organization_id) references public.training_participants(id, organization_id) on delete cascade, constraint training_certificates_class_org_fk foreign key (class_id, organization_id) references public.training_classes(id, organization_id) on delete cascade, constraint training_certificates_number_unique unique (organization_id, certificate_number)
);

create index if not exists trainings_org_status_idx on public.trainings(organization_id, status);
create index if not exists training_classes_training_date_idx on public.training_classes(organization_id, training_id, scheduled_at);
create index if not exists training_participants_class_idx on public.training_participants(organization_id, class_id, attendance_status);
create index if not exists training_materials_training_idx on public.training_materials(organization_id, training_id, status);
create index if not exists training_evidences_training_idx on public.training_evidences(organization_id, training_id, captured_at desc);

do $$ declare t text; begin
  foreach t in array array['trainings','training_classes','training_participants','training_materials','training_evidences','training_certificates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

-- END 020_trainings.sql

-- MIGRATION 021: alocações profissionais de técnicos
-- Dependências: 014, 017, 019
-- Tabelas/entidades: professional_allocations e tabelas de ausência, atividade, ocorrência, competência e histórico
-- Policies/funções/índices: trigger, RLS, FKs, constraints e índices
-- BEGIN 021_professional_allocations.sql
-- Alocação profissional, ocorrências e competência mensal. Não destrutiva.
-- Requer migrations 014, 017 e 019.

create table if not exists public.professional_allocations (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_id uuid not null, project_id uuid not null, technician_user_id uuid not null, supervisor_user_id uuid,
  role_name text not null, start_date date not null, end_date date not null, shift_start time, shift_end time,
  schedule_type text not null default 'fixed' check (schedule_type in ('fixed','rotating','on_call','custom')),
  weekly_days jsonb not null default '[]'::jsonb, status text not null default 'active' check (status in ('planned','active','paused','closed','cancelled')),
  substitution_for_id uuid, notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), closed_at timestamptz,
  constraint allocations_id_org_unique unique (id, organization_id),
  constraint allocations_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint allocations_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint allocations_technician_org_fk foreign key (organization_id, technician_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocations_supervisor_org_fk foreign key (organization_id, supervisor_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocations_substitution_org_fk foreign key (substitution_for_id, organization_id) references public.professional_allocations(id, organization_id) on delete restrict,
  constraint allocations_dates_check check (end_date >= start_date),
  constraint allocations_shift_check check (shift_end is null or shift_start is null or shift_end > shift_start)
);

create table if not exists public.allocation_absences (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, absence_date date not null, reason text not null, replacement_user_id uuid, created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  constraint allocation_absences_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade,
  constraint allocation_absences_replacement_org_fk foreign key (organization_id, replacement_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_absence_unique unique (allocation_id, absence_date)
);

create table if not exists public.allocation_activities (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, activity_date date not null, title text not null, description text, hours numeric(10,2) not null default 0 check (hours >= 0), status text not null default 'planned' check (status in ('planned','performed','cancelled')), created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint allocation_activities_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade
);

create table if not exists public.allocation_occurrences (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, occurred_at timestamptz not null, occurrence_type text not null, severity text not null default 'normal' check (severity in ('low','normal','high','critical')), description text not null, status text not null default 'open' check (status in ('open','investigating','resolved','cancelled')), resolved_at timestamptz, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint allocation_occurrences_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade
);

create table if not exists public.allocation_monthly_competencies (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, competence_month date not null, planned_hours numeric(10,2) not null default 0 check (planned_hours >= 0), performed_hours numeric(10,2) not null default 0 check (performed_hours >= 0), status text not null default 'draft' check (status in ('draft','submitted','approved','closed','cancelled')), submitted_at timestamptz, approved_by uuid, closed_at timestamptz, notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint allocation_competencies_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade,
  constraint allocation_competency_unique unique (allocation_id, competence_month),
  constraint allocation_competency_approver_org_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict
);

create table if not exists public.allocation_change_history (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, action text not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null default '{}'::jsonb,
  constraint allocation_history_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade
);

create index if not exists allocations_org_period_idx on public.professional_allocations(organization_id, technician_user_id, start_date, end_date, status);
create index if not exists allocation_absences_date_idx on public.allocation_absences(organization_id, absence_date);
create index if not exists allocation_activities_date_idx on public.allocation_activities(organization_id, allocation_id, activity_date);
create index if not exists allocation_occurrences_time_idx on public.allocation_occurrences(organization_id, allocation_id, occurred_at desc);
create index if not exists allocation_competencies_month_idx on public.allocation_monthly_competencies(organization_id, competence_month, status);

create or replace function public.prevent_closed_competency_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_allocation uuid; v_date date;
begin
  v_allocation := coalesce(new.allocation_id, old.allocation_id);
  v_date := coalesce(new.activity_date, (new.occurred_at at time zone 'UTC')::date, new.absence_date, old.activity_date, (old.occurred_at at time zone 'UTC')::date, old.absence_date);
  if exists (select 1 from public.allocation_monthly_competencies c where c.allocation_id = v_allocation and c.organization_id = coalesce(new.organization_id, old.organization_id) and c.status = 'closed' and date_trunc('month', c.competence_month) = date_trunc('month', v_date)) then
    raise exception using errcode='55000', message='Competência mensal fechada não pode ser alterada.';
  end if;
  return new;
end;
$$;
create or replace function public.prevent_closed_competency_row_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if (tg_op = 'UPDATE' and old.status = 'closed') or tg_op = 'DELETE' then
    raise exception using errcode='55000', message='Competência mensal fechada não pode ser alterada ou excluída.';
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists allocation_competency_closed_guard on public.allocation_monthly_competencies;
create trigger allocation_competency_closed_guard before update or delete on public.allocation_monthly_competencies for each row execute function public.prevent_closed_competency_row_change();
drop trigger if exists allocation_activity_closed_guard on public.allocation_activities;
create trigger allocation_activity_closed_guard before update on public.allocation_activities for each row execute function public.prevent_closed_competency_change();
drop trigger if exists allocation_occurrence_closed_guard on public.allocation_occurrences;
create trigger allocation_occurrence_closed_guard before update on public.allocation_occurrences for each row execute function public.prevent_closed_competency_change();
drop trigger if exists allocation_absence_closed_guard on public.allocation_absences;
create trigger allocation_absence_closed_guard before update on public.allocation_absences for each row execute function public.prevent_closed_competency_change();

alter table public.professional_allocations enable row level security;
alter table public.allocation_absences enable row level security;
alter table public.allocation_activities enable row level security;
alter table public.allocation_occurrences enable row level security;
alter table public.allocation_monthly_competencies enable row level security;
alter table public.allocation_change_history enable row level security;

do $$ declare t text; begin
  foreach t in array array['professional_allocations','allocation_absences','allocation_activities','allocation_occurrences','allocation_monthly_competencies','allocation_change_history'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

-- END 021_professional_allocations.sql

-- MIGRATION 022: agenda e ritos
-- Dependências: 014, 017, 019, 020, 021
-- Tabelas/entidades: calendar_events, calendar_event_participants, calendar_event_occurrences, calendar_event_history
-- Policies/funções/índices: RLS, FKs, constraints e índices
-- BEGIN 022_agenda_ritos.sql
-- Agenda e ritos persistidos. Não destrutiva.
-- Requer migrations 014, 017, 019, 020 e 021.

do $$ begin
  if to_regclass('public.project_tasks') is not null and not exists (select 1 from pg_constraint where conname = 'project_tasks_id_org_unique') then
    alter table public.project_tasks add constraint project_tasks_id_org_unique unique (id, organization_id);
  end if;
end $$;

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  title text not null check (length(trim(title)) >= 2),
  event_type text not null check (event_type in ('appointment','meeting','kickoff','audit','visit','training','ritual','follow_up','task')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'America/Sao_Paulo',
  location text,
  meeting_url text,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'scheduled' check (status in ('scheduled','confirmed','in_progress','completed','cancelled','archived')),
  reminder_minutes integer check (reminder_minutes is null or reminder_minutes >= 0),
  recurrence_rule text,
  recurrence_until timestamptz,
  recurrence_parent_id uuid,
  client_id uuid,
  contract_id uuid,
  service_id uuid,
  project_id uuid,
  task_id uuid,
  responsible_user_id uuid not null,
  notes text,
  result text,
  evidence_url text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint calendar_events_id_org_unique unique (id, organization_id),
  constraint calendar_events_dates_check check (ends_at > starts_at),
  constraint calendar_events_recurrence_check check (recurrence_until is null or recurrence_until >= starts_at),
  constraint calendar_events_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_events_client_org_fk foreign key (client_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint calendar_events_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint calendar_events_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint calendar_events_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint calendar_events_task_org_fk foreign key (task_id, organization_id) references public.project_tasks(id, organization_id) on delete restrict,
  constraint calendar_events_parent_org_fk foreign key (recurrence_parent_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade
);

create table if not exists public.calendar_event_participants (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  user_id uuid,
  external_name text,
  external_email text,
  response_status text not null default 'pending' check (response_status in ('pending','accepted','declined','tentative')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_event_participants_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_participants_user_org_fk foreign key (organization_id, user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_event_participants_identity_check check (user_id is not null or length(trim(coalesce(external_name,''))) >= 2),
  constraint calendar_event_participants_unique unique (event_id, user_id, external_email)
);

create table if not exists public.calendar_event_occurrences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  occurrence_starts_at timestamptz not null,
  occurrence_ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','confirmed','in_progress','completed','cancelled')),
  result text,
  evidence_url text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_event_occurrences_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_occurrences_dates_check check (occurrence_ends_at > occurrence_starts_at),
  constraint calendar_event_occurrence_unique unique (event_id, occurrence_starts_at)
);

create table if not exists public.calendar_event_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  action text not null check (action in ('created','updated','rescheduled','completed','cancelled','archived')),
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  before_snapshot jsonb,
  after_snapshot jsonb not null default '{}'::jsonb,
  constraint calendar_event_history_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade
);

create index if not exists calendar_events_org_period_idx on public.calendar_events(organization_id, starts_at, ends_at, status);
create index if not exists calendar_events_org_responsible_idx on public.calendar_events(organization_id, responsible_user_id, starts_at);
create index if not exists calendar_events_org_context_idx on public.calendar_events(organization_id, client_id, project_id, task_id);
create index if not exists calendar_event_participants_event_idx on public.calendar_event_participants(organization_id, event_id);
create index if not exists calendar_event_occurrences_event_idx on public.calendar_event_occurrences(organization_id, event_id, occurrence_starts_at);
create index if not exists calendar_event_history_event_idx on public.calendar_event_history(organization_id, event_id, changed_at desc);

alter table public.calendar_events enable row level security;
alter table public.calendar_event_participants enable row level security;
alter table public.calendar_event_occurrences enable row level security;
alter table public.calendar_event_history enable row level security;

do $$ declare t text; begin
  foreach t in array array['calendar_events','calendar_event_participants','calendar_event_occurrences','calendar_event_history'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

-- END 022_agenda_ritos.sql

-- MIGRATION 023: documentos e GED versionado
-- Dependências: 001, 014, 016, 017
-- Tabelas/entidades: documents, document_versions e bucket privado integralone-documents
-- Policies/funções/índices: RLS, Storage policies, FKs, constraints e índices
-- BEGIN 023_documents_ged.sql
-- GED e documentos versionados. Não destrutiva.
-- Requer migrations 001, 014, 016 e 017.

do $$ begin
  if to_regclass('public.implementation_tasks') is not null and not exists (select 1 from pg_constraint where conname = 'implementation_tasks_id_org_unique') then
    alter table public.implementation_tasks add constraint implementation_tasks_id_org_unique unique (id, organization_id);
  end if;
end $$;

insert into storage.buckets (id, name, public)
values ('integralone-documents', 'integralone-documents', false)
on conflict (id) do update set public = false;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  title text not null check (length(trim(title)) >= 2),
  classification text not null check (length(trim(classification)) >= 2),
  customer_id uuid,
  contract_id uuid,
  project_id uuid,
  standard_id uuid,
  project_task_id uuid,
  implementation_task_id uuid,
  status text not null default 'pending' check (status in ('draft','pending','approved','rejected','archived')),
  author_user_id uuid not null,
  approved_by uuid,
  approved_at timestamptz,
  current_version integer not null default 1 check (current_version > 0),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint documents_id_org_unique unique (id, organization_id),
  constraint documents_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint documents_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint documents_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint documents_standard_fk foreign key (standard_id) references public.standards(id) on delete restrict,
  constraint documents_project_task_org_fk foreign key (project_task_id, organization_id) references public.project_tasks(id, organization_id) on delete restrict,
  constraint documents_implementation_task_org_fk foreign key (implementation_task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict,
  constraint documents_author_org_fk foreign key (organization_id, author_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint documents_approver_org_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  organization_id uuid not null,
  version integer not null check (version > 0),
  file_name text not null check (length(trim(file_name)) >= 1),
  content_type text not null check (length(trim(content_type)) >= 3),
  file_size bigint not null check (file_size > 0),
  storage_path text not null unique,
  checksum text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint document_versions_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete cascade,
  constraint document_versions_number_unique unique (document_id, version),
  constraint document_versions_path_org_check check (storage_path like (organization_id::text || '/%'))
);

create index if not exists documents_org_status_idx on public.documents(organization_id, status, updated_at desc);
create index if not exists documents_org_links_idx on public.documents(organization_id, customer_id, contract_id, project_id);
create index if not exists document_versions_document_idx on public.document_versions(organization_id, document_id, version desc);

alter table public.documents enable row level security;
alter table public.document_versions enable row level security;

drop policy if exists documents_read_scoped on public.documents;
create policy documents_read_scoped on public.documents for select to authenticated
using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists documents_write_scoped on public.documents;
create policy documents_write_scoped on public.documents for all to authenticated
using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']))
with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
drop policy if exists document_versions_read_scoped on public.document_versions;
create policy document_versions_read_scoped on public.document_versions for select to authenticated
using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists document_versions_insert_scoped on public.document_versions;
create policy document_versions_insert_scoped on public.document_versions for insert to authenticated
with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));

drop policy if exists integralone_documents_storage_read on storage.objects;
create policy integralone_documents_storage_read on storage.objects for select to authenticated
using (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.is_org_member(public.active_org_id()));
drop policy if exists integralone_documents_storage_insert on storage.objects;
create policy integralone_documents_storage_insert on storage.objects for insert to authenticated
with check (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']));


-- END 023_documents_ged.sql

-- MIGRATION 024: portal externo do cliente
-- Dependências: 014, 022, 023
-- Tabelas/entidades: customer_portal_members, projeto access, comentários, evidências e auditoria
-- Policies/funções/índices: RLS, funções SECURITY DEFINER e Storage policies
-- BEGIN 024_customer_portal.sql
-- Portal externo do cliente. Não destrutiva; requer migrations 014, 022 e 023.

alter table if exists public.calendar_events add column if not exists client_visible boolean not null default false;
alter table if exists public.documents add column if not exists client_visible boolean not null default false;

create table if not exists public.customer_portal_members (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null, user_id uuid not null references auth.users(id) on delete restrict,
  role_key text not null check (role_key in ('manager','operational','viewer')),
  status text not null default 'active' check (status in ('active','inactive')),
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint portal_members_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint portal_members_unique unique (organization_id, customer_id, user_id),
  constraint portal_members_id_org_unique unique (id, organization_id)
);

create table if not exists public.customer_portal_project_access (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid not null, project_id uuid not null,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  constraint portal_project_access_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete cascade,
  constraint portal_project_access_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint portal_project_access_unique unique (portal_member_id, project_id),
  constraint portal_project_access_id_org_unique unique (id, organization_id)
);

create table if not exists public.customer_portal_comments (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid not null, author_user_id uuid not null references auth.users(id),
  project_id uuid, task_id uuid, document_id uuid, event_id uuid, body text not null check (length(trim(body)) between 2 and 4000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint portal_comments_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete cascade,
  constraint portal_comments_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint portal_comments_task_org_fk foreign key (task_id, organization_id) references public.project_tasks(id, organization_id) on delete cascade,
  constraint portal_comments_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete cascade,
  constraint portal_comments_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint portal_comments_target_check check (project_id is not null or task_id is not null or document_id is not null or event_id is not null)
);

create table if not exists public.customer_portal_evidence (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid not null, uploaded_by uuid not null references auth.users(id),
  project_id uuid, task_id uuid, document_id uuid, title text not null, storage_path text not null unique, content_type text not null, file_size bigint not null check (file_size > 0),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint portal_evidence_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete cascade,
  constraint portal_evidence_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint portal_evidence_task_org_fk foreign key (task_id, organization_id) references public.project_tasks(id, organization_id) on delete cascade,
  constraint portal_evidence_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete cascade,
  constraint portal_evidence_target_check check (project_id is not null or task_id is not null or document_id is not null)
);

create table if not exists public.customer_portal_audit (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid, user_id uuid references auth.users(id),
  action text not null, target_type text, target_id uuid, created_at timestamptz not null default now(), metadata jsonb not null default '{}'::jsonb,
  constraint portal_audit_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete set null
);

create index if not exists portal_members_user_idx on public.customer_portal_members(organization_id, user_id, status);
create index if not exists portal_project_access_member_idx on public.customer_portal_project_access(organization_id, portal_member_id, project_id);
create index if not exists portal_comments_target_idx on public.customer_portal_comments(organization_id, project_id, task_id, document_id, event_id, created_at desc);
create index if not exists portal_evidence_target_idx on public.customer_portal_evidence(organization_id, project_id, task_id, document_id, created_at desc);
create index if not exists portal_audit_idx on public.customer_portal_audit(organization_id, portal_member_id, created_at desc);

create or replace function public.portal_member_for_org(p_org uuid)
returns uuid language sql stable security definer set search_path = public, auth, pg_temp
as $$ select id from public.customer_portal_members where organization_id = p_org and user_id = auth.uid() and status = 'active' limit 1 $$;
create or replace function public.portal_has_project(p_org uuid, p_project uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$ select exists(select 1 from public.customer_portal_project_access a join public.customer_portal_members m on m.id=a.portal_member_id and m.organization_id=a.organization_id where a.organization_id=p_org and a.project_id=p_project and m.user_id=auth.uid() and m.status='active') $$;
revoke all on function public.portal_member_for_org(uuid) from public;
revoke all on function public.portal_has_project(uuid, uuid) from public;
grant execute on function public.portal_member_for_org(uuid) to authenticated;
grant execute on function public.portal_has_project(uuid, uuid) to authenticated;

alter table public.customer_portal_members enable row level security;
alter table public.customer_portal_project_access enable row level security;
alter table public.customer_portal_comments enable row level security;
alter table public.customer_portal_evidence enable row level security;
alter table public.customer_portal_audit enable row level security;

create policy portal_members_self_read on public.customer_portal_members for select to authenticated using (user_id = auth.uid() and status='active');
create policy portal_members_admin_manage on public.customer_portal_members for all to authenticated using (public.has_org_role(organization_id, array['admin','manager'])) with check (public.has_org_role(organization_id, array['admin','manager']));
create policy portal_project_access_self_read on public.customer_portal_project_access for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_project_access_admin_manage on public.customer_portal_project_access for all to authenticated using (public.has_org_role(organization_id, array['admin','manager'])) with check (public.has_org_role(organization_id, array['admin','manager']));
create policy portal_comments_read on public.customer_portal_comments for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_comments_insert on public.customer_portal_comments for insert to authenticated with check (portal_member_id = public.portal_member_for_org(organization_id) and author_user_id = auth.uid());
create policy portal_evidence_self_read on public.customer_portal_evidence for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_evidence_insert on public.customer_portal_evidence for insert to authenticated with check (portal_member_id = public.portal_member_for_org(organization_id) and uploaded_by = auth.uid());
create policy portal_audit_self_read on public.customer_portal_audit for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_audit_insert on public.customer_portal_audit for insert to authenticated with check (portal_member_id = public.portal_member_for_org(organization_id) and user_id = auth.uid());

create policy projects_portal_read on public.projects for select to authenticated using (public.portal_has_project(organization_id, id));
create policy project_tasks_portal_read on public.project_tasks for select to authenticated using (public.portal_has_project(organization_id, project_id));
create policy calendar_events_portal_read on public.calendar_events for select to authenticated using (client_visible and public.portal_has_project(organization_id, project_id));
create policy documents_portal_read on public.documents for select to authenticated using (client_visible and (public.portal_has_project(organization_id, project_id) or exists (select 1 from public.customer_portal_members m where m.organization_id=documents.organization_id and m.customer_id=documents.customer_id and m.user_id=auth.uid() and m.status='active')));

-- END 024_customer_portal.sql

-- MIGRATION 025: medições e competências mensais
-- Dependências: 017, 020, 024
-- Tabelas/entidades: measurement_competencies, measurement_entries, measurement_adjustments, measurement_history
-- Policies/funções/índices: RLS, triggers, FKs, constraints e índices
-- BEGIN 025_measurements.sql
-- Medições e competências mensais. Não destrutiva; requer 017 e 024.

create table if not exists public.measurement_competencies (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null, contract_id uuid not null, project_id uuid not null, service_id uuid not null,
  competence_month date not null check (competence_month = date_trunc('month', competence_month)::date),
  status text not null default 'draft' check (status in ('draft','in_review','client_approved','contested','closed','cancelled')),
  total_quantity numeric(14,3) not null default 0 check (total_quantity >= 0), total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  notes text, submitted_by uuid, submitted_at timestamptz, reviewed_by uuid, reviewed_at timestamptz, approved_by uuid, approved_at timestamptz, closed_by uuid, closed_at timestamptz,
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint measurement_competencies_id_org_unique unique (id, organization_id),
  constraint measurement_competencies_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint measurement_competencies_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint measurement_competencies_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint measurement_competencies_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint measurement_competencies_unique unique (organization_id, contract_id, project_id, service_id, competence_month),
  constraint measurement_competencies_submitted_org_fk foreign key (organization_id, submitted_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_competencies_reviewed_org_fk foreign key (organization_id, reviewed_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_competencies_closed_org_fk foreign key (organization_id, closed_by) references public.organization_members(organization_id, user_id) on delete restrict
);

create table if not exists public.measurement_entries (
  id uuid primary key default gen_random_uuid(), competency_id uuid not null, organization_id uuid not null, activity_date date not null, description text not null,
  quantity numeric(14,3) not null check (quantity > 0), unit_value numeric(14,2) not null check (unit_value >= 0), adjustment_amount numeric(14,2) not null default 0,
  total_value numeric(14,2) not null check (total_value >= 0), idempotency_key text not null, performed_by uuid not null, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint measurement_entries_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete cascade,
  constraint measurement_entries_performed_org_fk foreign key (organization_id, performed_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_entries_idempotency_unique unique (organization_id, idempotency_key)
);

create table if not exists public.measurement_adjustments (
  id uuid primary key default gen_random_uuid(), competency_id uuid not null, organization_id uuid not null, amount numeric(14,2) not null, reason text not null,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  constraint measurement_adjustments_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete cascade
);

create table if not exists public.measurement_history (
  id uuid primary key default gen_random_uuid(), competency_id uuid not null, organization_id uuid not null, action text not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null default '{}'::jsonb,
  constraint measurement_history_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete cascade
);

create index if not exists measurement_competencies_org_status_idx on public.measurement_competencies(organization_id, competence_month, status);
create index if not exists measurement_entries_competency_idx on public.measurement_entries(organization_id, competency_id, activity_date);
create index if not exists measurement_history_competency_idx on public.measurement_history(organization_id, competency_id, changed_at desc);

create or replace function public.measurement_recalculate_totals()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_id uuid := coalesce(new.competency_id, old.competency_id);
begin
  update public.measurement_competencies c set total_quantity = coalesce((select sum(e.quantity) from public.measurement_entries e where e.competency_id=v_id and e.organization_id=c.organization_id),0), total_amount = coalesce((select sum(e.total_value) from public.measurement_entries e where e.competency_id=v_id and e.organization_id=c.organization_id),0) + coalesce((select sum(a.amount) from public.measurement_adjustments a where a.competency_id=v_id and a.organization_id=c.organization_id),0), updated_at=now() where c.id=v_id;
  return coalesce(new, old);
end;
$$;
create or replace function public.measurement_closed_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from public.measurement_competencies c where c.id=coalesce(new.competency_id,old.competency_id) and c.organization_id=coalesce(new.organization_id,old.organization_id) and c.status='closed') then raise exception using errcode='55000', message='Competência encerrada não pode ser alterada.'; end if;
  return coalesce(new, old);
end;
$$;
create or replace function public.measurement_competency_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if old.organization_id <> new.organization_id or old.customer_id <> new.customer_id or old.contract_id <> new.contract_id or old.project_id <> new.project_id or old.service_id <> new.service_id or old.competence_month <> new.competence_month then
    raise exception using errcode='55000', message='Os vínculos da competência não podem ser alterados.';
  end if;
  if old.status = 'closed' then
    raise exception using errcode='55000', message='Competência encerrada não pode ser alterada.';
  end if;
  if old.status = 'client_approved' and new.status not in ('client_approved','closed') then
    raise exception using errcode='55000', message='Competência aprovada pelo cliente não pode retornar para edição.';
  end if;
  return new;
end;
$$;
drop trigger if exists measurement_competency_guard on public.measurement_competencies;
create trigger measurement_competency_guard before update on public.measurement_competencies for each row execute function public.measurement_competency_guard();
drop trigger if exists measurement_entries_totals on public.measurement_entries;
create trigger measurement_entries_totals after insert or update or delete on public.measurement_entries for each row execute function public.measurement_recalculate_totals();
drop trigger if exists measurement_entries_closed_guard on public.measurement_entries;
create trigger measurement_entries_closed_guard before insert or update or delete on public.measurement_entries for each row execute function public.measurement_closed_guard();
drop trigger if exists measurement_adjustments_totals on public.measurement_adjustments;
create trigger measurement_adjustments_totals after insert or update or delete on public.measurement_adjustments for each row execute function public.measurement_recalculate_totals();
drop trigger if exists measurement_adjustments_closed_guard on public.measurement_adjustments;
create trigger measurement_adjustments_closed_guard before insert or update or delete on public.measurement_adjustments for each row execute function public.measurement_closed_guard();

alter table public.measurement_competencies enable row level security;
alter table public.measurement_entries enable row level security;
alter table public.measurement_adjustments enable row level security;
alter table public.measurement_history enable row level security;
create policy measurements_member_read on public.measurement_competencies for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
create policy measurements_operation_write on public.measurement_competencies for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational']));
create policy measurement_entries_member_read on public.measurement_entries for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
create policy measurement_entries_operation_write on public.measurement_entries for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational']));
create policy measurement_adjustments_manager_write on public.measurement_adjustments for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']));
create policy measurement_history_member_read on public.measurement_history for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
create policy measurement_history_member_insert on public.measurement_history for insert to authenticated with check (organization_id=public.active_org_id() and public.is_org_member(organization_id) and changed_by=auth.uid());
create policy measurement_history_portal_insert on public.measurement_history for insert to authenticated with check (changed_by=auth.uid() and exists (select 1 from public.measurement_competencies c join public.customer_portal_members m on m.organization_id=c.organization_id and m.customer_id=c.customer_id where c.id=measurement_history.competency_id and c.organization_id=measurement_history.organization_id and c.status='client_approved' and m.user_id=auth.uid() and m.status='active' and m.role_key='manager'));

create policy measurements_portal_approve on public.measurement_competencies for update to authenticated using (status in ('in_review','contested') and exists (select 1 from public.customer_portal_members m where m.organization_id=measurement_competencies.organization_id and m.customer_id=measurement_competencies.customer_id and m.user_id=auth.uid() and m.status='active' and m.role_key='manager')) with check (status in ('client_approved','contested'));

-- END 025_measurements.sql
commit;
