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
