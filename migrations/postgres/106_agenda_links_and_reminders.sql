-- Additive reconciliation of 086, 088 and 089 on installations without these tables.
-- Never replace existing policies or mark the original files as executed.
do $guard$ begin
 if num_nonnulls(to_regclass('public.calendar_event_documents'),to_regclass('public.calendar_event_reminder_configs'),to_regclass('public.calendar_event_reminder_deliveries')) in (1,2) then
   raise exception 'Review existing agenda policies before reconciling';
 end if;
if to_regclass('public.calendar_event_documents') is not null then return; end if;
-- Contexto adicional de ritos ISO. Não destrutiva.
-- Requer migrations 013, 022 e 023.

alter table public.calendar_events
  add column if not exists standard_id uuid;

begin
  if not exists (select 1 from pg_constraint where conname = 'calendar_events_standard_fk') then
    alter table public.calendar_events
      add constraint calendar_events_standard_fk
      foreign key (standard_id) references public.standards(id) on delete restrict;
  end if;
end;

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

-- Integridade adicional da Agenda. Aditiva e não destrutiva.
-- Não remove tabelas, registros ou histórico.

begin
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
end;

create index if not exists calendar_events_org_implementation_task_idx
  on public.calendar_events(organization_id, implementation_task_id, starts_at);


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
-- Modelo persistido de lembretes da Agenda. Não envia mensagens.
-- Aditivo: não remove tabelas, registros ou histórico.

create table if not exists public.calendar_event_reminder_configs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_id uuid not null,
  participant_user_id uuid,
  participant_name text,
  participant_email text,
  channel text not null default 'email' check (channel in ('email','in_app','whatsapp')),
  trigger_type text not null check (trigger_type in ('before_5_days','before_2_days','day_of','overdue','cancelled','rescheduled')),
  status text not null default 'active' check (status in ('active','paused','cancelled')),
  responsible_user_id uuid not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_event_reminder_configs_event_org_fk
    foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_reminder_configs_participant_org_fk
    foreign key (organization_id, participant_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_event_reminder_configs_responsible_org_fk
    foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_event_reminder_configs_recipient_check
    check (participant_user_id is not null or length(trim(coalesce(participant_email,''))) >= 3),
  constraint calendar_event_reminder_configs_unique
    unique (event_id, participant_user_id, participant_email, channel, trigger_type),
  constraint calendar_event_reminder_configs_id_org_unique
    unique (id, organization_id)
);

create table if not exists public.calendar_event_reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  config_id uuid not null,
  event_id uuid not null,
  recipient_key text not null,
  channel text not null check (channel in ('email','in_app','whatsapp')),
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending','queued','sent','failed','skipped','cancelled')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  last_error text,
  sent_at timestamptz,
  responsible_user_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_event_reminder_deliveries_config_org_fk
    foreign key (config_id, organization_id) references public.calendar_event_reminder_configs(id, organization_id) on delete cascade,
  constraint calendar_event_reminder_deliveries_event_org_fk
    foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint calendar_event_reminder_deliveries_responsible_org_fk
    foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint calendar_event_reminder_deliveries_unique
    unique (config_id, recipient_key, scheduled_for)
);

create index if not exists calendar_event_reminder_configs_event_idx
  on public.calendar_event_reminder_configs(organization_id, event_id, status, trigger_type);
create index if not exists calendar_event_reminder_deliveries_due_idx
  on public.calendar_event_reminder_deliveries(organization_id, scheduled_for, status);

alter table public.calendar_event_reminder_configs enable row level security;
alter table public.calendar_event_reminder_deliveries enable row level security;


create policy calendar_event_reminder_configs_read_scoped
  on public.calendar_event_reminder_configs for select to authenticated
  using (
    organization_id = public.active_org_id()
    and exists (
      select 1 from public.calendar_events e
      where e.id = calendar_event_reminder_configs.event_id
        and e.organization_id = calendar_event_reminder_configs.organization_id
        and public.calendar_event_visible_to_user(e.organization_id,e.client_id,e.project_id,e.responsible_user_id,e.visibility_scope,e.event_type)
    )
  );


create policy calendar_event_reminder_configs_write_scoped
  on public.calendar_event_reminder_configs for all to authenticated
  using (organization_id = public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational','project_manager']))
  with check (organization_id = public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational','project_manager']));


create policy calendar_event_reminder_deliveries_read_scoped
  on public.calendar_event_reminder_deliveries for select to authenticated
  using (
    organization_id = public.active_org_id()
    and exists (
      select 1 from public.calendar_events e
      where e.id = calendar_event_reminder_deliveries.event_id
        and e.organization_id = calendar_event_reminder_deliveries.organization_id
        and public.calendar_event_visible_to_user(e.organization_id,e.client_id,e.project_id,e.responsible_user_id,e.visibility_scope,e.event_type)
    )
  );


create policy calendar_event_reminder_deliveries_write_scoped
  on public.calendar_event_reminder_deliveries for all to authenticated
  using (organization_id = public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational','project_manager']))
  with check (organization_id = public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational','project_manager']));

alter table public.calendar_events validate constraint calendar_events_implementation_task_org_fk;
declare t text; begin
 foreach t in array array['calendar_event_documents','calendar_event_reminder_configs','calendar_event_reminder_deliveries'] loop
  execute format('create policy agenda_event_visibility_boundary on public.%I as restrictive for all to authenticated using (
   organization_id=public.active_org_id() and exists(select 1 from public.calendar_events e where e.id=%I.event_id
   and e.organization_id=%I.organization_id and public.calendar_event_visible_to_user(e.organization_id,e.client_id,e.project_id,e.responsible_user_id,e.visibility_scope,e.event_type)))',t,t,t);
 end loop;
end;
end $guard$;
