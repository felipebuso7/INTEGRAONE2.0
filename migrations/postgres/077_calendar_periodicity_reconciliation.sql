-- Reconciliacao aditiva da Agenda.
-- Necessaria quando a migration 071 foi registrada ou parcialmente aplicada,
-- mas o schema exposto pelo PostgREST ainda não possui os campos de recorrência.

alter table public.calendar_events
  add column if not exists periodicity text not null default 'none',
  add column if not exists recurrence_config jsonb not null default '{}'::jsonb;

do $$ begin
  alter table public.calendar_events
    add constraint calendar_events_periodicity_reconciliation_check
    check (periodicity in ('none','monthly','quarterly','semiannual','annual','custom'));
exception when duplicate_object then null;
end $$;

create index if not exists calendar_events_org_periodicity_reconciliation_idx
  on public.calendar_events(organization_id, periodicity, starts_at);

comment on column public.calendar_events.periodicity is
  'Periodicidade persistida do evento de agenda; reconciliada sem apagar registros.';
