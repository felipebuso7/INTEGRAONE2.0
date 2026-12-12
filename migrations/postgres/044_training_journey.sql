-- Jornada operacional de treinamento: kickoff, planejamento, execução,
-- evidências, avaliação e encerramento. Aditiva e tenant-scoped.

create table if not exists public.training_journeys (
  id uuid primary key default gen_random_uuid(),
  training_id uuid not null,
  organization_id uuid not null,
  status text not null default 'kickoff' check (status in ('kickoff','planning','execution','evaluation','completed','cancelled')),
  progress integer not null default 0 check (progress between 0 and 100),
  kickoff jsonb not null default '{}'::jsonb,
  planning jsonb not null default '{}'::jsonb,
  execution jsonb not null default '{}'::jsonb,
  evaluation jsonb not null default '{}'::jsonb,
  closure jsonb not null default '{}'::jsonb,
  kickoff_event_id uuid,
  closed_at timestamptz,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint training_journeys_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade,
  constraint training_journeys_unique unique (training_id)
);

alter table public.training_evidences
  add column if not exists status text not null default 'submitted',
  add column if not exists file_name text,
  add column if not exists file_size bigint,
  add column if not exists content_type text,
  add column if not exists validated_by uuid,
  add column if not exists validated_at timestamptz,
  add column if not exists rejection_reason text;
do $$ begin
  alter table public.training_evidences add constraint training_evidences_status_check check (status in ('submitted','approved','rejected','archived'));
exception when duplicate_object then null; end $$;

create table if not exists public.training_history (
  id uuid primary key default gen_random_uuid(),
  training_id uuid not null,
  organization_id uuid not null,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint training_history_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade
);

do $$ begin
  if to_regclass('public.measurement_competencies') is not null then
    alter table public.measurement_competencies add column if not exists training_id uuid;
    if not exists (select 1 from pg_constraint where conname='measurement_competencies_training_org_fk') then
      alter table public.measurement_competencies add constraint measurement_competencies_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete restrict;
    end if;
  end if;
end $$;

create index if not exists training_journeys_org_status_idx on public.training_journeys(organization_id, status);
create index if not exists training_history_training_idx on public.training_history(organization_id, training_id, changed_at desc);
create index if not exists training_evidences_status_idx on public.training_evidences(organization_id, training_id, status);

alter table public.training_journeys enable row level security;
alter table public.training_history enable row level security;
do $$ begin
  execute 'drop policy if exists training_journeys_read_scoped on public.training_journeys';
  execute 'create policy training_journeys_read_scoped on public.training_journeys for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id))';
  execute 'drop policy if exists training_journeys_write_scoped on public.training_journeys';
  execute 'create policy training_journeys_write_scoped on public.training_journeys for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational''])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational'']))';
  execute 'drop policy if exists training_history_read_scoped on public.training_history';
  execute 'create policy training_history_read_scoped on public.training_history for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id))';
  execute 'drop policy if exists training_history_insert_scoped on public.training_history';
  execute 'create policy training_history_insert_scoped on public.training_history for insert to authenticated with check (organization_id=public.active_org_id() and public.is_org_member(organization_id) and changed_by=auth.uid())';
end $$;

create or replace function public.ensure_training_journey()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$ begin
  insert into public.training_journeys(training_id,organization_id,created_by,updated_by) values(new.id,new.organization_id,new.created_by,new.updated_by) on conflict (training_id) do nothing;
  return new;
end; $$;
drop trigger if exists trainings_create_journey on public.trainings;
create trigger trainings_create_journey after insert on public.trainings for each row execute function public.ensure_training_journey();

insert into public.training_journeys(training_id,organization_id,created_by,updated_by)
select t.id,t.organization_id,t.created_by,t.updated_by from public.trainings t
where not exists(select 1 from public.training_journeys j where j.training_id=t.id);
