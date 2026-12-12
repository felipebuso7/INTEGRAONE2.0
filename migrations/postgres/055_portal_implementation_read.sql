-- Leitura da jornada de implantação no Portal, limitada ao cliente autenticado.
-- Não concede escrita nem acesso entre organizações/clientes.

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementations' and policyname='implementations_portal_customer_read') then
    create policy implementations_portal_customer_read on public.implementations for select to authenticated using (
      exists (select 1 from public.customer_portal_members m where m.user_id=auth.uid() and m.organization_id=implementations.organization_id and m.customer_id=implementations.customer_id and m.status='active')
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_phases' and policyname='implementation_phases_portal_customer_read') then
    create policy implementation_phases_portal_customer_read on public.implementation_phases for select to authenticated using (
      exists (select 1 from public.implementations i join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active' where i.id=implementation_phases.implementation_id and i.organization_id=implementation_phases.organization_id)
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_items' and policyname='implementation_items_portal_customer_read') then
    create policy implementation_items_portal_customer_read on public.implementation_items for select to authenticated using (
      exists (select 1 from public.implementations i join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active' where i.id=implementation_items.implementation_id and i.organization_id=implementation_items.organization_id)
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_tasks' and policyname='implementation_tasks_portal_customer_read') then
    create policy implementation_tasks_portal_customer_read on public.implementation_tasks for select to authenticated using (
      exists (select 1 from public.implementations i join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active' where i.id=implementation_tasks.implementation_id and i.organization_id=implementation_tasks.organization_id)
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_documents' and policyname='implementation_documents_portal_customer_read') then
    create policy implementation_documents_portal_customer_read on public.implementation_documents for select to authenticated using (
      exists (select 1 from public.implementations i join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active' where i.id=implementation_documents.implementation_id and i.organization_id=implementation_documents.organization_id)
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_item_responses' and policyname='implementation_responses_portal_customer_read') then
    create policy implementation_responses_portal_customer_read on public.implementation_item_responses for select to authenticated using (
      exists (select 1 from public.implementations i join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active' where i.id=implementation_item_responses.implementation_id and i.organization_id=implementation_item_responses.organization_id)
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='implementation_evidence' and policyname='implementation_evidence_portal_customer_read') then
    create policy implementation_evidence_portal_customer_read on public.implementation_evidence for select to authenticated using (
      exists (select 1 from public.implementations i join public.customer_portal_members m on m.organization_id=i.organization_id and m.customer_id=i.customer_id and m.user_id=auth.uid() and m.status='active' where i.id=implementation_evidence.implementation_id and i.organization_id=implementation_evidence.organization_id)
    );
  end if;
end $$;
