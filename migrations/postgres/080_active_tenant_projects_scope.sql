-- 080_active_tenant_projects_scope.sql
-- Corrige a leitura multi-tenant permissiva da migration 014.
-- Não remove dados nem altera registros: somente substitui policies de acesso.

do $$
begin
  if to_regclass('public.projects') is not null then
    alter table public.projects enable row level security;
    drop policy if exists projects_read_scoped on public.projects;
    drop policy if exists projects_write_scoped on public.projects;
    drop policy if exists projects_portal_read on public.projects;

    create policy projects_read_scoped on public.projects
      for select to authenticated
      using (
        organization_id = public.active_org_id()
        and (
          public.has_org_role(organization_id, array['admin','manager','operational'])
          or public.has_profile_permission(organization_id, 'projects.read', client_id, id, null)
          or public.portal_has_project(organization_id, id)
        )
      );

    create policy projects_write_scoped on public.projects
      for all to authenticated
      using (
        organization_id = public.active_org_id()
        and (
          public.has_org_role(organization_id, array['admin','manager','operational'])
          or public.has_profile_permission(organization_id, 'projects.manage', client_id, id, null)
        )
      )
      with check (
        organization_id = public.active_org_id()
        and (
          public.has_org_role(organization_id, array['admin','manager','operational'])
          or public.has_profile_permission(organization_id, 'projects.manage', client_id, id, null)
        )
      );
  end if;

  if to_regclass('public.project_tasks') is not null then
    alter table public.project_tasks enable row level security;
    drop policy if exists project_tasks_read_scoped on public.project_tasks;
    drop policy if exists project_tasks_write_scoped on public.project_tasks;
    drop policy if exists project_tasks_portal_read on public.project_tasks;

    create policy project_tasks_read_scoped on public.project_tasks
      for select to authenticated
      using (
        organization_id = public.active_org_id()
        and exists (
          select 1 from public.projects p
          where p.id = project_tasks.project_id
            and p.organization_id = project_tasks.organization_id
            and (
              public.has_org_role(p.organization_id, array['admin','manager','operational'])
              or public.has_profile_permission(p.organization_id, 'projects.read', p.client_id, p.id, null)
              or public.portal_has_project(p.organization_id, p.id)
            )
        )
      );

    create policy project_tasks_write_scoped on public.project_tasks
      for all to authenticated
      using (
        organization_id = public.active_org_id()
        and exists (
          select 1 from public.projects p
          where p.id = project_tasks.project_id
            and p.organization_id = project_tasks.organization_id
            and (
              public.has_org_role(p.organization_id, array['admin','manager','operational'])
              or public.has_profile_permission(p.organization_id, 'projects.manage', p.client_id, p.id, null)
            )
        )
      )
      with check (
        organization_id = public.active_org_id()
        and exists (
          select 1 from public.projects p
          where p.id = project_tasks.project_id
            and p.organization_id = project_tasks.organization_id
            and (
              public.has_org_role(p.organization_id, array['admin','manager','operational'])
              or public.has_profile_permission(p.organization_id, 'projects.manage', p.client_id, p.id, null)
            )
        )
      );
  end if;

  if to_regclass('public.teams') is not null then
    alter table public.teams enable row level security;
    drop policy if exists teams_read_scoped on public.teams;
    create policy teams_read_scoped on public.teams
      for select to authenticated
      using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  end if;

  if to_regclass('public.team_members') is not null then
    alter table public.team_members enable row level security;
    drop policy if exists team_members_read_scoped on public.team_members;
    create policy team_members_read_scoped on public.team_members
      for select to authenticated
      using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  end if;
end $$;
