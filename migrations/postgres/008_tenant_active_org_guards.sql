-- Corrige políticas permissivas que aceitavam associação a qualquer tenant ativo.
-- Não remove dados nem políticas; restringe leitura/alteração ao tenant ativo da sessão.

alter policy leads_read_scoped on public.leads using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager','viewer']) or assigned_to=auth.uid())
);
alter policy leads_update_scoped on public.leads using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
) with check (
  organization_id=public.active_org_id()
  and updated_by=auth.uid()
  and (public.has_org_role(organization_id,array['admin','manager']) or assigned_to=auth.uid())
);
alter policy leads_delete_scoped on public.leads using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
);

alter policy activities_read_scoped on public.lead_activities using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager','viewer']) or responsible_user_id=auth.uid())
);
alter policy activities_update_scoped on public.lead_activities using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and (public.has_org_role(organization_id,array['admin','manager']) or responsible_user_id=auth.uid())
) with check (organization_id=public.active_org_id() and updated_by=auth.uid());
alter policy activities_delete_scoped on public.lead_activities using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
);

alter policy transfers_read_scoped on public.lead_transfers using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
  and public.is_org_member(organization_id)
);

alter policy customers_read_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','viewer'])
);
alter policy customers_update_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
) with check (organization_id=public.active_org_id());
alter policy customer_contacts_read_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','viewer'])
);
alter policy customer_contacts_update_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
) with check (organization_id=public.active_org_id() and updated_by=auth.uid());
