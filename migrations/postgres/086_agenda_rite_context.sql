-- Contexto adicional de ritos ISO. Não destrutiva.
-- Requer migrations 013, 022 e 023.

alter table public.calendar_events
  add column if not exists standard_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'calendar_events_standard_fk') then
    alter table public.calendar_events
      add constraint calendar_events_standard_fk
      foreign key (standard_id) references public.standards(id) on delete restrict;
  end if;
end $$;

create index if not exists calendar_events_org_standard_idx
  on public.calendar_events(organization_id, standard_id, starts_at);

create table if not exists public.calendar_event_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  document_id uuid not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint calendar_event_documents_event_org_fk
    foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_documents_document_org_fk
    foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete restrict,
  constraint calendar_event_documents_unique unique (event_id, document_id)
);

create index if not exists calendar_event_documents_event_idx
  on public.calendar_event_documents(organization_id, event_id);

alter table public.calendar_event_documents enable row level security;

drop policy if exists calendar_event_documents_read_scoped on public.calendar_event_documents;
create policy calendar_event_documents_read_scoped
  on public.calendar_event_documents for select to authenticated
  using (organization_id = public.active_org_id() and public.is_org_member(organization_id));

drop policy if exists calendar_event_documents_write_scoped on public.calendar_event_documents;
create policy calendar_event_documents_write_scoped
  on public.calendar_event_documents for all to authenticated
  using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']))
  with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
