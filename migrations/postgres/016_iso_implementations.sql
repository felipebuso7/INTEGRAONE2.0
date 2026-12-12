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
