-- Agenda e ritos persistidos. Não destrutiva.
-- Requer migrations 014, 017, 019, 020 e 021.

do $$ begin
  if to_regclass('public.project_tasks') is not null and not exists (select 1 from pg_constraint where conname = 'project_tasks_id_org_unique') then
    alter table public.project_tasks add constraint project_tasks_id_org_unique unique (id, organization_id);
  end if;
end $$;

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  title text not null check (length(trim(title)) >= 2),
  event_type text not null check (event_type in ('appointment','meeting','kickoff','audit','visit','training','ritual','follow_up','task')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'America/Sao_Paulo',
  location text,
  meeting_url text,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'scheduled' check (status in ('scheduled','confirmed','in_progress','completed','cancelled','archived')),
  reminder_minutes integer check (reminder_minutes is null or reminder_minutes >= 0),
  recurrence_rule text,
  recurrence_until timestamptz,
  recurrence_parent_id uuid,
  client_id uuid,
  contract_id uuid,
  service_id uuid,
  project_id uuid,
  task_id uuid,
  responsible_user_id uuid not null,
  notes text,
  result text,
  evidence_url text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint calendar_events_id_org_unique unique (id, organization_id),
  constraint calendar_events_dates_check check (ends_at > starts_at),
  constraint calendar_events_recurrence_check check (recurrence_until is null or recurrence_until >= starts_at),
  constraint calendar_events_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_events_client_org_fk foreign key (client_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint calendar_events_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint calendar_events_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint calendar_events_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint calendar_events_task_org_fk foreign key (task_id, organization_id) references public.project_tasks(id, organization_id) on delete restrict,
  constraint calendar_events_parent_org_fk foreign key (recurrence_parent_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade
);

create table if not exists public.calendar_event_participants (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  user_id uuid,
  external_name text,
  external_email text,
  response_status text not null default 'pending' check (response_status in ('pending','accepted','declined','tentative')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_event_participants_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_participants_user_org_fk foreign key (organization_id, user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_event_participants_identity_check check (user_id is not null or length(trim(coalesce(external_name,''))) >= 2),
  constraint calendar_event_participants_unique unique (event_id, user_id, external_email)
);

create table if not exists public.calendar_event_occurrences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  occurrence_starts_at timestamptz not null,
  occurrence_ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','confirmed','in_progress','completed','cancelled')),
  result text,
  evidence_url text,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_event_occurrences_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_occurrences_dates_check check (occurrence_ends_at > occurrence_starts_at),
  constraint calendar_event_occurrence_unique unique (event_id, occurrence_starts_at)
);

create table if not exists public.calendar_event_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  action text not null check (action in ('created','updated','rescheduled','completed','cancelled','archived')),
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  before_snapshot jsonb,
  after_snapshot jsonb not null default '{}'::jsonb,
  constraint calendar_event_history_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade
);

create index if not exists calendar_events_org_period_idx on public.calendar_events(organization_id, starts_at, ends_at, status);
create index if not exists calendar_events_org_responsible_idx on public.calendar_events(organization_id, responsible_user_id, starts_at);
create index if not exists calendar_events_org_context_idx on public.calendar_events(organization_id, client_id, project_id, task_id);
create index if not exists calendar_event_participants_event_idx on public.calendar_event_participants(organization_id, event_id);
create index if not exists calendar_event_occurrences_event_idx on public.calendar_event_occurrences(organization_id, event_id, occurrence_starts_at);
create index if not exists calendar_event_history_event_idx on public.calendar_event_history(organization_id, event_id, changed_at desc);

alter table public.calendar_events enable row level security;
alter table public.calendar_event_participants enable row level security;
alter table public.calendar_event_occurrences enable row level security;
alter table public.calendar_event_history enable row level security;

do $$ declare t text; begin
  foreach t in array array['calendar_events','calendar_event_participants','calendar_event_occurrences','calendar_event_history'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;
