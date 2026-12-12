-- Contextos adicionais da Agenda. Migration aditiva e não destrutiva.

alter table public.calendar_events
  add column if not exists description text,
  add column if not exists lead_id uuid,
  add column if not exists implementation_id uuid,
  add column if not exists training_id uuid,
  add column if not exists allocation_id uuid,
  add column if not exists workplace_name text,
  add column if not exists department_name text,
  add column if not exists origin text;

create index if not exists calendar_events_org_lead_idx on public.calendar_events(organization_id, lead_id, starts_at);
create index if not exists calendar_events_org_implementation_idx on public.calendar_events(organization_id, implementation_id, starts_at);
create index if not exists calendar_events_org_training_idx on public.calendar_events(organization_id, training_id, starts_at);
create index if not exists calendar_events_org_allocation_idx on public.calendar_events(organization_id, allocation_id, starts_at);

create or replace function public.validate_calendar_event_context_links()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.lead_id is not null and not exists (select 1 from public.leads where id=new.lead_id and organization_id=new.organization_id and status <> 'archived') then
    raise exception using errcode='23503', message='Lead inválido para a organização ativa.';
  end if;
  if new.implementation_id is not null and not exists (select 1 from public.implementations where id=new.implementation_id and organization_id=new.organization_id and status <> 'cancelled') then
    raise exception using errcode='23503', message='Implantação inválida para a organização ativa.';
  end if;
  if new.training_id is not null and not exists (select 1 from public.trainings where id=new.training_id and organization_id=new.organization_id and status <> 'cancelled') then
    raise exception using errcode='23503', message='Treinamento inválido para a organização ativa.';
  end if;
  if new.allocation_id is not null and not exists (select 1 from public.professional_allocations where id=new.allocation_id and organization_id=new.organization_id and status <> 'cancelled') then
    raise exception using errcode='23503', message='Alocação inválida para a organização ativa.';
  end if;
  if new.implementation_id is not null and new.client_id is not null and not exists (select 1 from public.implementations where id=new.implementation_id and organization_id=new.organization_id and customer_id=new.client_id) then
    raise exception using errcode='23514', message='Implantação e cliente precisam pertencer ao mesmo vínculo.';
  end if;
  if new.training_id is not null and new.client_id is not null and not exists (select 1 from public.trainings where id=new.training_id and organization_id=new.organization_id and customer_id=new.client_id) then
    raise exception using errcode='23514', message='Treinamento e cliente precisam pertencer ao mesmo vínculo.';
  end if;
  if new.allocation_id is not null and new.client_id is not null and not exists (select 1 from public.professional_allocations where id=new.allocation_id and organization_id=new.organization_id and customer_id=new.client_id) then
    raise exception using errcode='23514', message='Alocação e cliente precisam pertencer ao mesmo vínculo.';
  end if;
  return new;
end;
$$;

drop trigger if exists calendar_events_context_links_guard on public.calendar_events;
create trigger calendar_events_context_links_guard
before insert or update of lead_id, implementation_id, training_id, allocation_id, client_id, organization_id
on public.calendar_events for each row execute function public.validate_calendar_event_context_links();

