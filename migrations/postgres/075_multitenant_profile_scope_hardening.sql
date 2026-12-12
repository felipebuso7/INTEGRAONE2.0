-- Endurecimento de escopo multi-tenant e por perfil.
-- Aditiva: não remove dados, arquivos ou registros de auditoria.
-- Requer as fundações 001, 014, 016, 031, 043, 055, 058, 063, 067 e 072.

create or replace function public.has_profile_scope(
  target_org uuid,
  target_customer uuid default null,
  target_project uuid default null,
  target_site text default null
) returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$
  select public.has_org_role(target_org, array['admin','manager','operational'])
    or exists (
      select 1
        from public.organization_profile_assignments a
        join public.access_profiles p on p.code = a.profile_code and p.status = 'active'
       where a.organization_id = target_org
         and a.user_id = auth.uid()
         and a.status = 'active'
         and p.scope_mode in ('tenant','authorized_tenants')
    )
    or exists (
      select 1
        from public.organization_profile_assignments a
        join public.access_profiles p on p.code = a.profile_code and p.status = 'active'
        join public.organization_profile_assignment_scopes s
          on s.assignment_id = a.id and s.organization_id = a.organization_id
       where a.organization_id = target_org
         and a.user_id = auth.uid()
         and a.status = 'active'
         and p.scope_mode = 'assigned_records'
         and (
           (target_customer is not null and s.customer_id = target_customer)
           or (target_project is not null and s.project_id = target_project)
           or (target_site is not null and s.site_reference = target_site)
         )
    )
$$;

create or replace function public.has_profile_permission(
  target_org uuid,
  required_permission text,
  target_customer uuid default null,
  target_project uuid default null,
  target_site text default null
) returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.organization_profile_assignments a
      join public.access_profiles p on p.code = a.profile_code and p.status = 'active'
     where a.organization_id = target_org
       and a.user_id = auth.uid()
       and a.status = 'active'
       and p.permissions @> array[required_permission]::text[]
       and public.has_profile_scope(target_org, target_customer, target_project, target_site)
  )
$$;

revoke all on function public.has_profile_permission(uuid,text,uuid,uuid,text) from public;
grant execute on function public.has_profile_permission(uuid,text,uuid,uuid,text) to authenticated;
revoke all on function public.has_profile_scope(uuid,uuid,uuid,text) from public;
grant execute on function public.has_profile_scope(uuid,uuid,uuid,text) to authenticated;

-- O acesso direto a uma implantação deve respeitar cliente/projeto atribuído.
alter table public.implementations enable row level security;
drop policy if exists implementations_read_scoped on public.implementations;
create policy implementations_read_scoped on public.implementations
for select to authenticated using (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'implementations.read', customer_id, project_id, null)
    or (public.has_org_role(organization_id, array['consultant']) and exists (select 1 from public.implementation_assignments a where a.implementation_id=implementations.id and a.organization_id=implementations.organization_id and a.user_id=auth.uid() and a.status='active'))
    or exists (
      select 1 from public.customer_portal_members m
       where m.organization_id = implementations.organization_id
         and m.customer_id = implementations.customer_id
         and m.user_id = auth.uid() and m.status = 'active'
    )
  )
);
drop policy if exists implementations_write_scoped on public.implementations;
create policy implementations_write_scoped on public.implementations
for all to authenticated using (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'implementations.manage', customer_id, project_id, null)
    or (public.has_org_role(organization_id, array['consultant']) and exists (select 1 from public.implementation_assignments a where a.implementation_id=implementations.id and a.organization_id=implementations.organization_id and a.user_id=auth.uid() and a.status='active'))
  )
) with check (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'implementations.manage', customer_id, project_id, null)
    or (public.has_org_role(organization_id, array['consultant']) and exists (select 1 from public.implementation_assignments a where a.implementation_id=implementations.id and a.organization_id=implementations.organization_id and a.user_id=auth.uid() and a.status='active'))
  )
);

-- Tabelas filhas herdam o escopo da implantação. As policies do portal continuam
-- sendo OR-ed pelo PostgreSQL para permitir somente o cliente correspondente.
do $$
declare
  t text;
  child_tables text[] := array[
    'implementation_phases','implementation_clauses','implementation_requirements',
    'implementation_items','implementation_tasks','implementation_documents',
    'implementation_model_snapshots','implementation_item_responses','implementation_evidence',
    'implementation_history','implementation_approvals','implementation_nonconformities',
    'implementation_action_plans','implementation_assignments','implementation_events',
    'implementation_event_participants','implementation_event_minutes','implementation_event_attachments',
    'implementation_event_history','implementation_document_versions','implementation_document_history',
    'implementation_questions'
  ];
begin
  foreach t in array child_tables loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
      execute format($policy$
        create policy %I_read_scoped on public.%I for select to authenticated using (
          organization_id = public.active_org_id()
          and exists (
            select 1 from public.implementations i
             where i.id = %I.implementation_id
               and i.organization_id = %I.organization_id
               and (
                 public.has_org_role(i.organization_id, array['admin','manager','operational'])
                 or public.has_profile_permission(i.organization_id, 'implementations.read', i.customer_id, i.project_id, null)
                 or (public.has_org_role(i.organization_id, array['consultant']) and exists (select 1 from public.implementation_assignments a where a.implementation_id=i.id and a.organization_id=i.organization_id and a.user_id=auth.uid() and a.status='active'))
                 or exists (select 1 from public.customer_portal_members m where m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active')
               )
          )
        )
      $policy$, t, t, t, t);
      execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
      execute format($policy$
        create policy %I_write_scoped on public.%I for all to authenticated using (
          organization_id = public.active_org_id()
          and exists (
            select 1 from public.implementations i
             where i.id = %I.implementation_id
               and i.organization_id = %I.organization_id
               and (
                 public.has_org_role(i.organization_id, array['admin','manager','operational'])
                 or public.has_profile_permission(i.organization_id, 'implementations.manage', i.customer_id, i.project_id, null)
                 or (public.has_org_role(i.organization_id, array['consultant']) and exists (select 1 from public.implementation_assignments a where a.implementation_id=i.id and a.organization_id=i.organization_id and a.user_id=auth.uid() and a.status='active'))
               )
          )
        ) with check (
          organization_id = public.active_org_id()
          and exists (
            select 1 from public.implementations i
             where i.id = %I.implementation_id
               and i.organization_id = %I.organization_id
               and (
                 public.has_org_role(i.organization_id, array['admin','manager','operational'])
                 or public.has_profile_permission(i.organization_id, 'implementations.manage', i.customer_id, i.project_id, null)
                 or (public.has_org_role(i.organization_id, array['consultant']) and exists (select 1 from public.implementation_assignments a where a.implementation_id=i.id and a.organization_id=i.organization_id and a.user_id=auth.uid() and a.status='active'))
               )
          )
        )
      $policy$, t, t, t, t, t, t);
    end if;
  end loop;
end $$;

-- Projetos e tarefas: gestores/consultores só recebem registros atribuídos por
-- escopo; administradores e operação mantêm o escopo operacional do tenant.
alter table public.projects enable row level security;
drop policy if exists projects_read_scoped on public.projects;
create policy projects_read_scoped on public.projects for select to authenticated using (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'projects.read', client_id, id, null)
    or (public.has_org_role(organization_id, array['project_manager']) and exists (select 1 from public.team_members tm where tm.organization_id=projects.organization_id and tm.user_id=auth.uid() and tm.team_id=projects.team_id and tm.status='active'))
    or public.portal_has_project(organization_id, id)
  )
);
drop policy if exists projects_write_scoped on public.projects;
create policy projects_write_scoped on public.projects for all to authenticated using (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'projects.manage', client_id, id, null)
    or (public.has_org_role(organization_id, array['project_manager']) and exists (select 1 from public.team_members tm where tm.organization_id=projects.organization_id and tm.user_id=auth.uid() and tm.team_id=projects.team_id and tm.status='active'))
  )
) with check (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'projects.manage', client_id, id, null)
    or (public.has_org_role(organization_id, array['project_manager']) and exists (select 1 from public.team_members tm where tm.organization_id=projects.organization_id and tm.user_id=auth.uid() and tm.team_id=projects.team_id and tm.status='active'))
  )
);

drop policy if exists project_tasks_read_scoped on public.project_tasks;
create policy project_tasks_read_scoped on public.project_tasks for select to authenticated using (
  organization_id = public.active_org_id() and exists (
    select 1 from public.projects p where p.id=project_tasks.project_id and p.organization_id=project_tasks.organization_id
      and (public.has_org_role(p.organization_id,array['admin','manager','operational']) or public.has_profile_permission(p.organization_id,'projects.read',p.client_id,p.id,null) or public.portal_has_project(p.organization_id,p.id))
  )
);
drop policy if exists project_tasks_write_scoped on public.project_tasks;
create policy project_tasks_write_scoped on public.project_tasks for all to authenticated using (
  organization_id = public.active_org_id() and exists (
    select 1 from public.projects p where p.id=project_tasks.project_id and p.organization_id=project_tasks.organization_id
      and (public.has_org_role(p.organization_id,array['admin','manager','operational']) or public.has_profile_permission(p.organization_id,'projects.manage',p.client_id,p.id,null))
  )
) with check (
  organization_id = public.active_org_id() and exists (
    select 1 from public.projects p where p.id=project_tasks.project_id and p.organization_id=project_tasks.organization_id
      and (public.has_org_role(p.organization_id,array['admin','manager','operational']) or public.has_profile_permission(p.organization_id,'projects.manage',p.client_id,p.id,null))
  )
);

-- GED privado: remove a leitura genérica por membro do tenant e mantém acesso
-- administrativo, escopo atribuído e portal do cliente correspondente.
drop policy if exists integralone_documents_recovery_read on storage.objects;
drop policy if exists integralone_iso_document_storage_read on storage.objects;
create policy integralone_documents_scoped_read on storage.objects for select to authenticated using (
  bucket_id = 'integralone-documents'
  and split_part(name, '/', 1) = public.active_org_id()::text
  and (
    public.has_org_role(public.active_org_id(), array['admin','manager','operational'])
    or exists (
      select 1 from public.implementation_document_versions v
      join public.implementations i on i.id=v.implementation_id and i.organization_id=v.organization_id
       where v.organization_id=public.active_org_id() and v.storage_path=name
         and public.has_profile_permission(i.organization_id,'documents.read',i.customer_id,i.project_id,null)
    )
    or exists (
      select 1 from public.customer_portal_members m
      join public.implementations i on i.organization_id=m.organization_id and i.customer_id=m.customer_id
      join public.implementation_document_versions v on v.implementation_id=i.id and v.organization_id=i.organization_id
       where m.organization_id=public.active_org_id() and m.user_id=auth.uid() and m.status='active' and v.storage_path=name
    )
  )
);

-- Inserção/alteração continua vinculada ao tenant e a perfis operacionais ou
-- administrativos. Upload por consultor permanece protegido pelo endpoint, que
-- valida a implantação antes de criar o objeto e o registro documental.
drop policy if exists integralone_documents_recovery_insert on storage.objects;
create policy integralone_documents_scoped_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'integralone-documents'
  and split_part(name, '/', 1) = public.active_org_id()::text
  and public.has_org_role(public.active_org_id(), array['admin','manager','operational'])
);

