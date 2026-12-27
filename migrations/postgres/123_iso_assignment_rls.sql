-- Prevent recursive RLS expansion from the assignment lookup in migration 075.
-- Check only the caller's active assignment in the active tenant.
create or replace function public.has_active_iso_assignment(target_org uuid, target_implementation uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select target_org = public.active_org_id()
    and public.has_org_role(target_org, array['consultant'])
    and exists (
      select 1 from public.implementation_assignments a
      where a.organization_id = target_org
        and a.implementation_id = target_implementation
        and a.user_id = auth.uid()
        and a.status = 'active'
    )
$$;
revoke all on function public.has_active_iso_assignment(uuid, uuid) from public, anon;
grant execute on function public.has_active_iso_assignment(uuid, uuid) to authenticated;

alter policy implementations_read_scoped on public.implementations using (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'implementations.read', customer_id, project_id, null)
    or public.has_active_iso_assignment(implementations.organization_id, implementations.id)
    or exists (
      select 1 from public.customer_portal_members m
       where m.organization_id = implementations.organization_id
         and m.customer_id = implementations.customer_id
         and m.user_id = auth.uid() and m.status = 'active'
    )
  )
);
alter policy implementations_write_scoped on public.implementations using (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'implementations.manage', customer_id, project_id, null)
    or public.has_active_iso_assignment(implementations.organization_id, implementations.id)
  )
) with check (
  organization_id = public.active_org_id()
  and (
    public.has_org_role(organization_id, array['admin','manager','operational'])
    or public.has_profile_permission(organization_id, 'implementations.manage', customer_id, project_id, null)
    or public.has_active_iso_assignment(implementations.organization_id, implementations.id)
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
    if exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname=t||'_read_scoped')
       and exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname=t||'_write_scoped') then
      execute format($policy$
        alter policy %I_read_scoped on public.%I using (
          organization_id = public.active_org_id()
          and exists (
            select 1 from public.implementations i
             where i.id = %I.implementation_id
               and i.organization_id = %I.organization_id
               and (
                 public.has_org_role(i.organization_id, array['admin','manager','operational'])
                 or public.has_profile_permission(i.organization_id, 'implementations.read', i.customer_id, i.project_id, null)
                 or public.has_active_iso_assignment(i.organization_id, i.id)
                 or exists (select 1 from public.customer_portal_members m where m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active')
               )
          )
        )
      $policy$, t, t, t, t);
      execute format($policy$
        alter policy %I_write_scoped on public.%I using (
          organization_id = public.active_org_id()
          and exists (
            select 1 from public.implementations i
             where i.id = %I.implementation_id
               and i.organization_id = %I.organization_id
               and (
                 public.has_org_role(i.organization_id, array['admin','manager','operational'])
                 or public.has_profile_permission(i.organization_id, 'implementations.manage', i.customer_id, i.project_id, null)
                 or public.has_active_iso_assignment(i.organization_id, i.id)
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
                 or public.has_active_iso_assignment(i.organization_id, i.id)
               )
          )
        )
      $policy$, t, t, t, t, t, t);
    end if;
  end loop;
end $$;
