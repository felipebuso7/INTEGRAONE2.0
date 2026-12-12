-- Correção de segurança do Portal do Cliente. Não destrutiva.
-- Requer migrations 023 e 024.

drop policy if exists document_versions_portal_read on public.document_versions;
create policy document_versions_portal_read on public.document_versions
for select to authenticated
using (
  exists (
    select 1
    from public.documents d
    where d.id = document_versions.document_id
      and d.organization_id = document_versions.organization_id
      and d.client_visible = true
      and d.status <> 'archived'
      and (
        public.portal_has_project(d.organization_id, d.project_id)
        or exists (
          select 1
          from public.customer_portal_members m
          where m.organization_id = d.organization_id
            and m.customer_id = d.customer_id
            and m.user_id = auth.uid()
            and m.status = 'active'
        )
      )
  )
);

drop policy if exists integralone_documents_storage_read on storage.objects;
create policy integralone_documents_storage_read on storage.objects
for select to authenticated
using (
  bucket_id = 'integralone-documents'
  and (
    (
      split_part(name, '/', 1) = public.active_org_id()::text
      and public.is_org_member(public.active_org_id())
    )
    or exists (
      select 1
      from public.customer_portal_members m
      where m.organization_id::text = split_part(name, '/', 1)
        and m.user_id = auth.uid()
        and m.status = 'active'
    )
  )
);
