-- Expande as opções de recorrência sem apagar eventos existentes.

do $$ begin
  if to_regclass('public.calendar_events') is not null then
    alter table public.calendar_events drop constraint if exists calendar_events_periodicity_check;
    alter table public.calendar_events drop constraint if exists calendar_events_periodicity_reconciliation_check;
    alter table public.calendar_events add constraint calendar_events_periodicity_check
      check (periodicity in ('none','daily','weekly','biweekly','monthly','quarterly','semiannual','annual','custom'));
  end if;
end $$;

comment on column public.calendar_events.recurrence_config is
  'Configuração persistida da série: count e weekdays, além de extensões futuras.';
