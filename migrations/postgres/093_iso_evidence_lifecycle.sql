-- Ciclo de evidências ISO: respostas do cliente, reenvio e validação.
-- Migration aditiva, tenant-scoped e sem remoção de dados.

comment on table public.implementation_evidence is
  'Evidências versionadas da implantação ISO. Registros anteriores permanecem preservados.';

create index if not exists implementation_evidence_current_idx
  on public.implementation_evidence(organization_id, implementation_id, item_id, status, version desc);

-- O portal pode enviar uma resposta ou uma nova evidência somente para a
-- implantação do próprio cliente. A validação continua exclusiva da equipe.
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_item_responses' and policyname='implementation_responses_portal_customer_insert') then
    create policy implementation_responses_portal_customer_insert on public.implementation_item_responses
      for insert to authenticated
      with check (
        status in ('draft','submitted')
        and organization_id = public.active_org_id()
        and exists (
          select 1 from public.implementations i
          join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active'
          where i.id=implementation_item_responses.implementation_id and i.organization_id=implementation_item_responses.organization_id
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_item_responses' and policyname='implementation_responses_portal_customer_update') then
    create policy implementation_responses_portal_customer_update on public.implementation_item_responses
      for update to authenticated
      using (
        organization_id = public.active_org_id()
        and status in ('rejected','draft')
        and exists (
          select 1 from public.implementations i
          join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active'
          where i.id=implementation_item_responses.implementation_id and i.organization_id=implementation_item_responses.organization_id
        )
      )
      with check (
        status in ('draft','submitted')
        and organization_id = public.active_org_id()
        and exists (
          select 1 from public.implementations i
          join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active'
          where i.id=implementation_item_responses.implementation_id and i.organization_id=implementation_item_responses.organization_id
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_evidence' and policyname='implementation_evidence_portal_customer_insert') then
    create policy implementation_evidence_portal_customer_insert on public.implementation_evidence
      for insert to authenticated
      with check (
        status = 'submitted'
        and organization_id = public.active_org_id()
        and split_part(storage_path, '/', 1) = organization_id::text
        and uploaded_by = auth.uid()
        and exists (
          select 1 from public.implementations i
          join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active'
          where i.id=implementation_evidence.implementation_id and i.organization_id=implementation_evidence.organization_id
        )
      );
  end if;
end $$;

-- Uploads do portal usam o mesmo bucket privado, sempre sob a pasta do tenant.
drop policy if exists integralone_documents_portal_insert on storage.objects;
create policy integralone_documents_portal_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'integralone-documents'
  and split_part(name, '/', 1) = public.active_org_id()::text
  and exists (
    select 1 from public.customer_portal_members m
    where m.organization_id=public.active_org_id() and m.user_id=auth.uid() and m.status='active'
  )
);

drop policy if exists integralone_iso_evidence_storage_read on storage.objects;
create policy integralone_iso_evidence_storage_read on storage.objects for select to authenticated using (
  bucket_id = 'integralone-documents'
  and split_part(name, '/', 1) = public.active_org_id()::text
  and exists (
    select 1 from public.implementation_evidence e
    join public.implementations i on i.id=e.implementation_id and i.organization_id=e.organization_id
    join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active'
    where e.organization_id=public.active_org_id() and e.storage_path=name and e.status <> 'archived'
  )
);
