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
