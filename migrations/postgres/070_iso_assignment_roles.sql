-- Papéis funcionais da implantação ISO e atribuições de pessoas.
-- Migration aditiva: preserva atribuições e tarefas existentes.

alter table public.standard_template_tasks
  add column if not exists default_responsible_role_id uuid;

alter table public.implementation_tasks
  add column if not exists responsible_role_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'standard_template_tasks_default_role_fk') then
    alter table public.standard_template_tasks
      add constraint standard_template_tasks_default_role_fk
      foreign key (default_responsible_role_id, organization_id)
      references public.standard_roles(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_tasks_responsible_role_fk') then
    alter table public.implementation_tasks
      add constraint implementation_tasks_responsible_role_fk
      foreign key (responsible_role_id, organization_id)
      references public.standard_roles(id, organization_id) on delete restrict;
  end if;
end $$;

create index if not exists implementation_tasks_role_idx
  on public.implementation_tasks(organization_id, implementation_id, responsible_role_id, status);

create or replace function public.sync_implementation_task_role()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.source_task_id is not null then
    select default_responsible_role_id into new.responsible_role_id
      from public.standard_template_tasks
     where id = new.source_task_id and organization_id = new.organization_id;
  end if;
  return new;
end;
$$;

drop trigger if exists implementation_task_role_sync on public.implementation_tasks;
create trigger implementation_task_role_sync
before insert or update of source_task_id, organization_id
on public.implementation_tasks
for each row execute function public.sync_implementation_task_role();

alter table public.implementation_assignments enable row level security;
drop policy if exists implementation_assignments_read on public.implementation_assignments;
create policy implementation_assignments_read on public.implementation_assignments
for select to authenticated
using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists implementation_assignments_write on public.implementation_assignments;
create policy implementation_assignments_write on public.implementation_assignments
for all to authenticated
using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','project_manager','operational']))
with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','project_manager','operational']));

create or replace function public.seed_iso_roles_for_organization()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.standard_roles (organization_id, code, name, description, created_by, updated_by)
  values
    (new.id, 'system_management_manager', 'Gestor do Sistema de Gestão', 'Responsável pela coordenação do sistema de gestão.', new.created_by, new.created_by),
    (new.id, 'quality_analyst', 'Analista de Qualidade', 'Responsável por documentos, requisitos e evidências.', new.created_by, new.created_by),
    (new.id, 'consultant', 'Consultor', 'Responsável pela execução da implantação.', new.created_by, new.created_by),
    (new.id, 'internal_auditor', 'Auditor Interno', 'Responsável por auditorias internas.', new.created_by, new.created_by),
    (new.id, 'lead_auditor', 'Auditor Líder', 'Responsável pela condução e aprovação da auditoria.', new.created_by, new.created_by),
    (new.id, 'customer_owner', 'Responsável do Cliente', 'Ponto focal do cliente.', new.created_by, new.created_by),
    (new.id, 'top_management', 'Alta Direção', 'Representante da alta direção.', new.created_by, new.created_by)
  on conflict (organization_id, code) do nothing;
  return new;
end;
$$;

insert into public.standard_roles (organization_id, code, name, description, created_by, updated_by)
select o.id, r.code, r.name, r.description, o.created_by, o.created_by
  from public.organizations o
 cross join (values
   ('system_management_manager','Gestor do Sistema de Gestão','Responsável pela coordenação do sistema de gestão.'),
   ('quality_analyst','Analista de Qualidade','Responsável por documentos, requisitos e evidências.'),
   ('consultant','Consultor','Responsável pela execução da implantação.'),
   ('internal_auditor','Auditor Interno','Responsável por auditorias internas.'),
   ('lead_auditor','Auditor Líder','Responsável pela condução e aprovação da auditoria.'),
   ('customer_owner','Responsável do Cliente','Ponto focal do cliente.'),
   ('top_management','Alta Direção','Representante da alta direção.')
 ) as r(code,name,description)
on conflict (organization_id, code) do nothing;

drop trigger if exists organization_iso_roles_seed on public.organizations;
create trigger organization_iso_roles_seed
after insert on public.organizations
for each row execute function public.seed_iso_roles_for_organization();
