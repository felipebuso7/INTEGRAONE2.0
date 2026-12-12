-- Ritos ISO, atas versionadas e histórico de auditoria.
-- Aditiva e não destrutiva; mantém implementation_events existentes.

alter table public.implementation_events
  add column if not exists customer_id uuid,
  add column if not exists agenda_event_id uuid,
  add column if not exists agenda text,
  add column if not exists objective text,
  add column if not exists decisions text,
  add column if not exists risks text,
  add column if not exists opportunities text,
  add column if not exists actions text,
  add column if not exists minutes_status text not null default 'not_started',
  add column if not exists minutes_version integer not null default 0,
  add column if not exists completed_by uuid,
  add column if not exists completed_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_events_customer_org_fk') then
    alter table public.implementation_events add constraint implementation_events_customer_org_fk
      foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_events_minutes_status_check') then
    alter table public.implementation_events add constraint implementation_events_minutes_status_check
      check (minutes_status in ('not_started','draft','submitted','approved','needs_correction'));
  end if;
end $$;

update public.implementation_events e
set customer_id = i.customer_id
from public.implementations i
where i.id = e.implementation_id and i.organization_id = e.organization_id and e.customer_id is null;

create table if not exists public.implementation_event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  user_id uuid,
  external_name text,
  external_email text,
  role_name text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint implementation_event_participant_event_fk foreign key (event_id) references public.implementation_events(id) on delete cascade,
  constraint implementation_event_participant_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_event_participant_member_fk foreign key (organization_id, user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_event_participant_target_check check (user_id is not null or length(trim(coalesce(external_name,''))) >= 2)
);

create table if not exists public.implementation_event_minutes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft','submitted','approved','needs_correction')),
  content text not null default '',
  decisions text,
  risks text,
  opportunities text,
  actions text,
  comment text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  approved_by uuid,
  approved_at timestamptz,
  constraint implementation_event_minutes_event_fk foreign key (event_id) references public.implementation_events(id) on delete cascade,
  constraint implementation_event_minutes_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_event_minutes_approver_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_event_minutes_unique unique (event_id, version)
);

create table if not exists public.implementation_event_attachments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  file_name text not null,
  content_type text not null,
  file_size bigint not null check (file_size > 0),
  storage_path text not null unique,
  uploaded_by uuid not null references auth.users(id),
  uploaded_at timestamptz not null default now(),
  constraint implementation_event_attachment_event_fk foreign key (event_id) references public.implementation_events(id) on delete cascade,
  constraint implementation_event_attachment_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_event_attachment_path_org_check check (storage_path like (organization_id::text || '/%'))
);

create table if not exists public.implementation_event_history (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint implementation_event_history_event_fk foreign key (event_id) references public.implementation_events(id) on delete cascade,
  constraint implementation_event_history_impl_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade
);

create index if not exists implementation_events_customer_idx on public.implementation_events(organization_id, customer_id, starts_at, status);
create index if not exists implementation_event_minutes_lookup_idx on public.implementation_event_minutes(organization_id, implementation_id, event_id, version desc);
create index if not exists implementation_event_history_lookup_idx on public.implementation_event_history(organization_id, implementation_id, event_id, changed_at desc);
create index if not exists implementation_event_attachments_lookup_idx on public.implementation_event_attachments(organization_id, implementation_id, event_id, uploaded_at desc);

do $$ declare t text; begin
  foreach t in array array['implementation_event_participants','implementation_event_minutes','implementation_event_attachments','implementation_event_history'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

drop policy if exists integralone_iso_event_attachment_read on storage.objects;
create policy integralone_iso_event_attachment_read on storage.objects for select to authenticated
using (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.is_org_member(public.active_org_id()));
drop policy if exists integralone_iso_event_attachment_insert on storage.objects;
create policy integralone_iso_event_attachment_insert on storage.objects for insert to authenticated
with check (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']));
