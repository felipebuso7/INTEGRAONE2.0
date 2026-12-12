-- Storage privado do GED/Portal. Correção aditiva e reexecutável.
-- Não remove policies, objetos ou arquivos existentes.

insert into storage.buckets (id, name, public)
values ('integralone-documents', 'integralone-documents', false)
on conflict (id) do update set public = false;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_read') then
    create policy integralone_documents_recovery_read on storage.objects
      for select to authenticated
      using (
        bucket_id = 'integralone-documents'
        and (
          (split_part(name, '/', 1) = public.active_org_id()::text and public.is_org_member(public.active_org_id()))
          or exists (
            select 1 from public.customer_portal_members m
            where m.organization_id::text = split_part(name, '/', 1)
              and m.user_id = auth.uid()
              and m.status = 'active'
          )
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_insert') then
    create policy integralone_documents_recovery_insert on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'integralone-documents'
        and split_part(name, '/', 1) = public.active_org_id()::text
        and public.has_org_role(public.active_org_id(), array['admin','manager','operational'])
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_update') then
    create policy integralone_documents_recovery_update on storage.objects
      for update to authenticated
      using (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']))
      with check (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'integralone_documents_recovery_delete') then
    create policy integralone_documents_recovery_delete on storage.objects
      for delete to authenticated
      using (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']));
  end if;
end $$;
