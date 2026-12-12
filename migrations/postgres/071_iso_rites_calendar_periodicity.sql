-- Completa os vínculos dos ritos ISO com a agenda.
-- Aditiva e não destrutiva: preserva eventos e ocorrências existentes.

alter table public.calendar_events
  add column if not exists phase_id uuid,
  add column if not exists periodicity text not null default 'none',
  add column if not exists recurrence_config jsonb not null default '{}'::jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'calendar_events_phase_org_fk') then
    alter table public.calendar_events
      add constraint calendar_events_phase_org_fk
      foreign key (phase_id, organization_id)
      references public.implementation_phases(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'calendar_events_periodicity_check') then
    alter table public.calendar_events
      add constraint calendar_events_periodicity_check
      check (periodicity in ('none','monthly','quarterly','semiannual','annual','custom'));
  end if;
end $$;

create index if not exists calendar_events_iso_rite_idx
  on public.calendar_events(organization_id, implementation_id, phase_id, periodicity, starts_at);
