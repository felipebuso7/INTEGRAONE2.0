-- Perfis persistidos, escopos e auditoria. Não destrutiva; não altera os papéis legados.
-- Requer 001, 005, 008 e 011.

create table if not exists public.access_profiles (
  code text primary key,
  label text not null,
  description text,
  scope_mode text not null check (scope_mode in ('tenant','assigned_records','portal_customer','authorized_tenants')),
  permissions text[] not null default '{}',
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_profile_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  profile_code text not null references public.access_profiles(code) on delete restrict,
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organization_profile_assignments_unique unique (organization_id, user_id, profile_code),
  constraint organization_profile_assignments_id_org_unique unique (id, organization_id)
);

create table if not exists public.organization_profile_assignment_scopes (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  organization_id uuid not null,
  customer_id uuid,
  project_id uuid,
  site_reference text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint profile_assignment_scopes_assignment_org_fk foreign key (assignment_id, organization_id) references public.organization_profile_assignments(id, organization_id) on delete cascade,
  constraint profile_assignment_scopes_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint profile_assignment_scopes_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint profile_assignment_scopes_target_check check (customer_id is not null or project_id is not null or site_reference is not null),
  constraint profile_assignment_scopes_unique unique (assignment_id, customer_id, project_id, site_reference)
);

create table if not exists public.organization_profile_assignment_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  assignment_id uuid not null,
  action text not null check (action in ('created','updated','activated','deactivated','archived','scope_added','scope_removed')),
  changed_by uuid not null references auth.users(id),
  snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint profile_assignment_history_assignment_org_fk foreign key (assignment_id, organization_id) references public.organization_profile_assignments(id, organization_id) on delete restrict
);

insert into public.access_profiles(code,label,description,scope_mode,permissions)
values
 ('master_admin','Administrador Master','Acesso autorizado a múltiplos tenants.','authorized_tenants',array['organization.read','organization.update','members.manage','roles.manage','data.read','data.create','data.update','data.archive']),
 ('organization_admin','Administrador da organização','Administração do tenant ativo.','tenant',array['organization.read','organization.update','members.manage','roles.manage','data.read','data.create','data.update','data.archive']),
 ('commercial','Comercial','CRM, clientes, catálogo e contratos comerciais.','assigned_records',array['organization.read','data.read','catalog.services.read','contracts.read','crm.leads.read','crm.leads.create','crm.leads.update','crm.leads.archive','crm.leads.convert','crm.customers.read','crm.customers.create','crm.customers.update','crm.customers.archive','crm.contacts.manage']),
 ('finance','Financeiro','Contratos, serviços, medições e documentos autorizados.','tenant',array['contracts.read','catalog.services.read','measurements.read','measurements.review','documents.read']),
 ('consultant','Consultor','Clientes e projetos atribuídos, ISO, tarefas e documentos.','assigned_records',array['crm.customers.read','projects.read','implementations.read','standards.read','documents.read','agenda.read','training.read']),
 ('auditor','Auditor','Leitura de clientes e projetos atribuídos.','assigned_records',array['crm.customers.read','projects.read','implementations.read','standards.read','documents.read','agenda.read']),
 ('project_manager','Gestor de Projetos','Gestão dos projetos autorizados, equipes, tarefas e agenda.','assigned_records',array['crm.customers.read','projects.read','projects.manage','agenda.read','agenda.manage','allocation.read','service_operations.read']),
 ('client_viewer','Cliente/Visualizador','Acesso somente leitura ao portal do cliente.','portal_customer',array[]::text[]),
 ('operational','Operacional','Execução operacional atribuída.','assigned_records',array['organization.read','data.read','catalog.services.read','contracts.read','projects.read','projects.manage','agenda.read','agenda.manage','training.read','training.manage','documents.read','documents.manage','measurements.read','measurements.manage','service_operations.read','service_operations.manage'])
on conflict (code) do nothing;

create index if not exists organization_profile_assignments_user_idx on public.organization_profile_assignments(organization_id,user_id,status);
create index if not exists profile_assignment_scopes_customer_idx on public.organization_profile_assignment_scopes(organization_id,customer_id);
create index if not exists profile_assignment_scopes_project_idx on public.organization_profile_assignment_scopes(organization_id,project_id);
create index if not exists profile_assignment_history_assignment_idx on public.organization_profile_assignment_history(organization_id,assignment_id,created_at desc);

create or replace function public.record_profile_assignment_history()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.organization_profile_assignment_history(organization_id,assignment_id,action,changed_by,snapshot)
  values (new.organization_id,new.id,case when tg_op='INSERT' then 'created' when new.status='inactive' then 'deactivated' when old.status='inactive' and new.status='active' then 'activated' else 'updated' end,coalesce(auth.uid(),new.updated_by),to_jsonb(new));
  return new;
end;
$$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='profile_assignment_history_trigger') then
    create trigger profile_assignment_history_trigger after insert or update on public.organization_profile_assignments for each row execute function public.record_profile_assignment_history();
  end if;
end $$;

create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.organization_members m
    where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active'
      and coalesce(m.profile_key,m.role_key)=any(allowed_roles)
  ) or exists(
    select 1 from public.organization_profile_assignments a
    where a.organization_id=target_org and a.user_id=auth.uid() and a.status='active'
      and a.profile_code=any(allowed_roles)
  )
$$;

create or replace function public.has_profile_scope(target_org uuid, target_customer uuid default null, target_project uuid default null, target_site text default null)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.organization_profile_assignments a
    where a.organization_id=target_org and a.user_id=auth.uid() and a.status='active'
      and not exists (select 1 from public.organization_profile_assignment_scopes s where s.assignment_id=a.id and s.organization_id=target_org)
  ) or exists(
    select 1 from public.organization_profile_assignments a
    join public.organization_profile_assignment_scopes s on s.assignment_id=a.id and s.organization_id=a.organization_id
    where a.organization_id=target_org and a.user_id=auth.uid() and a.status='active'
      and (target_customer is not null and s.customer_id=target_customer or target_project is not null and s.project_id=target_project or target_site is not null and s.site_reference=target_site)
  )
$$;

alter table public.access_profiles enable row level security;
alter table public.organization_profile_assignments enable row level security;
alter table public.organization_profile_assignment_scopes enable row level security;
alter table public.organization_profile_assignment_history enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='access_profiles' and policyname='access_profiles_authenticated_read') then
    create policy access_profiles_authenticated_read on public.access_profiles for select to authenticated using (status='active');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organization_profile_assignments' and policyname='profile_assignments_self_read') then
    create policy profile_assignments_self_read on public.organization_profile_assignments for select to authenticated using (organization_id=public.active_org_id() and (user_id=auth.uid() or public.has_org_role(organization_id,array['admin','manager'])));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organization_profile_assignments' and policyname='profile_assignments_admin_write') then
    create policy profile_assignments_admin_write on public.organization_profile_assignments for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organization_profile_assignment_scopes' and policyname='profile_assignment_scopes_member_read') then
    create policy profile_assignment_scopes_member_read on public.organization_profile_assignment_scopes for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organization_profile_assignment_scopes' and policyname='profile_assignment_scopes_admin_write') then
    create policy profile_assignment_scopes_admin_write on public.organization_profile_assignment_scopes for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organization_profile_assignment_history' and policyname='profile_assignment_history_admin_read') then
    create policy profile_assignment_history_admin_read on public.organization_profile_assignment_history for select to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']));
  end if;
end $$;

revoke all on function public.has_profile_scope(uuid,uuid,uuid,text) from public;
grant execute on function public.has_profile_scope(uuid,uuid,uuid,text) to authenticated;
