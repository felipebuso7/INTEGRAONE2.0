-- Agenda Workspace: agendas persistidas e metadados visuais dos eventos.
-- Migration aditiva e reexecutável. Não remove tabelas, dados, constraints ou policies existentes.

create table if not exists public.calendar_agendas (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 120),
  color text not null default 'pavao' check (color in ('tomate','flamingo','tangerina','banana','salvia','manjericao','pavao','mirtilo','lavanda','uva','grafite')),
  owner_user_id uuid not null,
  is_visible boolean not null default true,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_agendas_id_org_unique unique (id, organization_id),
  constraint calendar_agendas_owner_org_fk foreign key (organization_id, owner_user_id) references public.organization_members(organization_id, user_id) on delete restrict
);

do $$ begin
  if to_regclass('public.calendar_events') is not null then
    alter table public.calendar_events add column if not exists all_day boolean not null default false;
    alter table public.calendar_events add column if not exists color text not null default 'pavao';
    alter table public.calendar_events add column if not exists agenda_id uuid;
    if not exists (select 1 from pg_constraint where conname = 'calendar_events_agenda_org_fk') then
      alter table public.calendar_events add constraint calendar_events_agenda_org_fk foreign key (agenda_id, organization_id) references public.calendar_agendas(id, organization_id) on delete restrict;
    end if;
    if not exists (select 1 from pg_constraint where conname = 'calendar_events_color_check') then
      alter table public.calendar_events add constraint calendar_events_color_check check (color in ('tomate','flamingo','tangerina','banana','salvia','manjericao','pavao','mirtilo','lavanda','uva','grafite'));
    end if;
  end if;
end $$;

create index if not exists calendar_agendas_org_visible_idx on public.calendar_agendas(organization_id, is_visible, name);
create index if not exists calendar_agendas_org_owner_idx on public.calendar_agendas(organization_id, owner_user_id);
create index if not exists calendar_events_org_agenda_idx on public.calendar_events(organization_id, agenda_id, starts_at, ends_at);

alter table public.calendar_agendas enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='calendar_agendas' and policyname='calendar_agendas_read_scoped') then
    create policy calendar_agendas_read_scoped on public.calendar_agendas for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='calendar_agendas' and policyname='calendar_agendas_write_scoped') then
    create policy calendar_agendas_write_scoped on public.calendar_agendas for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational'])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
  end if;
end $$;
