-- Integridade adicional da Agenda. Aditiva e não destrutiva.
-- Não remove tabelas, registros ou histórico.

do $$ begin
  if to_regclass('public.calendar_events') is not null
     and to_regclass('public.implementation_tasks') is not null
     and not exists (
       select 1 from pg_constraint
       where conname = 'calendar_events_implementation_task_org_fk'
     ) then
    alter table public.calendar_events
      add constraint calendar_events_implementation_task_org_fk
      foreign key (implementation_task_id, organization_id)
      references public.implementation_tasks(id, organization_id)
      on delete restrict
      not valid;
  end if;
end $$;

create index if not exists calendar_events_org_implementation_task_idx
  on public.calendar_events(organization_id, implementation_task_id, starts_at);

drop policy if exists calendar_event_documents_read_scoped on public.calendar_event_documents;
create policy calendar_event_documents_read_scoped
  on public.calendar_event_documents for select to authenticated
  using (
    organization_id = public.active_org_id()
    and public.is_org_member(organization_id)
    and exists (
      select 1
      from public.calendar_events e
      where e.id = calendar_event_documents.event_id
        and e.organization_id = calendar_event_documents.organization_id
        and public.calendar_event_visible_to_user(
          e.organization_id,
          e.client_id,
          e.project_id,
          e.responsible_user_id,
          e.visibility_scope,
          e.event_type
        )
    )
  );

drop policy if exists calendar_event_documents_write_scoped on public.calendar_event_documents;
create policy calendar_event_documents_write_scoped
  on public.calendar_event_documents for all to authenticated
  using (
    organization_id = public.active_org_id()
    and public.has_org_role(organization_id, array['admin','manager','operational','project_manager'])
  )
  with check (
    organization_id = public.active_org_id()
    and public.has_org_role(organization_id, array['admin','manager','operational','project_manager'])
  );
