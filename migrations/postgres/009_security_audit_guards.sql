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
