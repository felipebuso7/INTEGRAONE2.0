alter table public.leads add column if not exists conversion_status text not null default 'open';
alter table public.leads add column if not exists converted_at timestamptz;
alter table public.leads add column if not exists converted_by uuid references auth.users(id);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'leads_conversion_status_check') then
    alter table public.leads add constraint leads_conversion_status_check check (conversion_status in ('open','converted'));
  end if;
end $$;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  source_lead_id uuid references public.leads(id) on delete restrict,
  legal_name text not null check (length(trim(legal_name)) >= 2),
  trade_name text,
  tax_id text,
  contact_name text,
  email text,
  phone text,
  address jsonb not null default '{}'::jsonb,
  responsible_user_id uuid not null references auth.users(id),
  status text not null default 'active' check (status in ('active','inactive','archived')),
  notes text,
  converted_at timestamptz not null default now(),
  converted_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_org_source_lead_unique unique (organization_id, source_lead_id),
  constraint customers_org_id_unique unique (id, organization_id)
);

create index if not exists customers_org_status_idx on public.customers(organization_id, status);
create index if not exists customers_org_tax_idx on public.customers(organization_id, tax_id);
create index if not exists customers_org_name_idx on public.customers(organization_id, legal_name);

alter table public.customers enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customers' and policyname='customers_read_scoped') then
    create policy customers_read_scoped on public.customers for select using (public.is_org_member(organization_id) and public.has_org_role(organization_id,array['admin','manager','viewer']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customers' and policyname='customers_insert_scoped') then
    create policy customers_insert_scoped on public.customers for insert with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']) and converted_by=auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customers' and policyname='customers_update_scoped') then
    create policy customers_update_scoped on public.customers for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (organization_id=public.active_org_id());
  end if;
end $$;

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
set search_path = public, pg_temp
as $$
declare
  v_org uuid;
  v_lead public.leads%rowtype;
  v_customer public.customers%rowtype;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  v_org := public.active_org_id();
  if v_org is null or not public.has_org_role(v_org,array['admin','manager']) then raise exception 'Permissão insuficiente.' using errcode='42501'; end if;
  if length(trim(coalesce(p_legal_name,''))) < 2 then raise exception 'Razão social/nome é obrigatória.' using errcode='22023'; end if;
  if p_status is null or p_status not in ('active','inactive','archived') then raise exception 'Status do cliente inválido.' using errcode='22023'; end if;
  if p_responsible_user_id is null or not public.is_org_member(v_org) then raise exception 'Responsável inválido.' using errcode='22023'; end if;
  if not exists (select 1 from public.organization_members where organization_id=v_org and user_id=p_responsible_user_id and status='active') then raise exception 'Responsável deve pertencer à organização ativa.' using errcode='22023'; end if;
  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception 'Lead não encontrado.' using errcode='P0002'; end if;
  if v_lead.conversion_status='converted' then raise exception 'Lead já convertido.' using errcode='23505'; end if;
  if p_tax_id is not null and length(trim(p_tax_id)) > 0 and exists (select 1 from public.customers where organization_id=v_org and lower(trim(tax_id))=lower(trim(p_tax_id)) and status <> 'archived') then raise exception 'Já existe um cliente com este CNPJ.' using errcode='23505'; end if;
  if exists (select 1 from public.customers where organization_id=v_org and lower(trim(legal_name))=lower(trim(p_legal_name)) and status <> 'archived') then raise exception 'Já existe um cliente com este nome.' using errcode='23505'; end if;
  insert into public.customers (organization_id,source_lead_id,legal_name,trade_name,tax_id,contact_name,email,phone,address,responsible_user_id,status,notes,converted_at,converted_by)
  values (v_org,p_lead_id,trim(p_legal_name),nullif(trim(p_trade_name),''),nullif(trim(p_tax_id),''),nullif(trim(p_contact_name),''),nullif(trim(p_email),''),nullif(trim(p_phone),''),coalesce(p_address,'{}'::jsonb),p_responsible_user_id,p_status,p_notes,now(),auth.uid()) returning * into v_customer;
  update public.leads set conversion_status='converted', converted_at=now(), converted_by=auth.uid(), updated_by=auth.uid(), updated_at=now() where id=p_lead_id and organization_id=v_org;
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json) values (auth.uid(),v_org,'lead_converted_to_customer',jsonb_build_object('lead_id',p_lead_id,'customer_id',v_customer.id));
  return jsonb_build_object('customer',to_jsonb(v_customer),'lead',(select to_jsonb(l) from public.leads l where l.id=p_lead_id));
end;
$$;

revoke all on function public.convert_lead_to_customer(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) from public;
grant execute on function public.convert_lead_to_customer(uuid,text,text,text,text,text,text,jsonb,uuid,text,text) to authenticated;
