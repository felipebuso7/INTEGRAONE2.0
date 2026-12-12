-- Alinha a autorização comercial do backend ao RLS do CRM.
-- Não destrutiva: somente substitui a expressão das policies existentes.

alter policy customers_read_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','commercial','viewer'])
);

alter policy customers_insert_scoped on public.customers with check (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
  and converted_by=auth.uid()
);

alter policy customers_update_scoped on public.customers using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
) with check (organization_id=public.active_org_id());

alter policy customer_contacts_read_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.is_org_member(organization_id)
  and public.has_org_role(organization_id,array['admin','manager','commercial','viewer'])
);

alter policy customer_contacts_insert_scoped on public.customer_contacts with check (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
  and created_by=auth.uid()
  and updated_by=auth.uid()
);

alter policy customer_contacts_update_scoped on public.customer_contacts using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager','commercial'])
) with check (organization_id=public.active_org_id() and updated_by=auth.uid());
