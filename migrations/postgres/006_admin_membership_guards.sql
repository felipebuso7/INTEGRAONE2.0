-- Reforça a associação inicial e impede elevação indevida por gestores.
-- Não remove dados nem objetos; apenas ajusta políticas existentes.

alter policy members_admin_insert on public.organization_members
  with check (
    (
      public.has_org_role(organization_id, array['admin'])
      and public.is_org_member(organization_id)
    )
    or (
      public.has_org_role(organization_id, array['manager'])
      and public.is_org_member(organization_id)
      and coalesce(profile_key, role_key) in ('commercial', 'operational', 'viewer')
    )
    or (
      public.is_org_creator(organization_id)
      and user_id = auth.uid()
      and coalesce(profile_key, role_key) = 'admin'
    )
  );

alter policy members_creator_insert on public.organization_members
  with check (
    public.is_org_creator(organization_id)
    and user_id = auth.uid()
    and coalesce(profile_key, role_key) = 'admin'
  );
