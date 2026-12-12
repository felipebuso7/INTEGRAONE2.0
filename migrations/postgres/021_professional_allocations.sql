-- Alocação profissional, ocorrências e competência mensal. Não destrutiva.
-- Requer migrations 014, 017 e 019.

create table if not exists public.professional_allocations (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_id uuid not null, project_id uuid not null, technician_user_id uuid not null, supervisor_user_id uuid,
  role_name text not null, start_date date not null, end_date date not null, shift_start time, shift_end time,
  schedule_type text not null default 'fixed' check (schedule_type in ('fixed','rotating','on_call','custom')),
  weekly_days jsonb not null default '[]'::jsonb, status text not null default 'active' check (status in ('planned','active','paused','closed','cancelled')),
  substitution_for_id uuid, notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), closed_at timestamptz,
  constraint allocations_id_org_unique unique (id, organization_id),
  constraint allocations_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint allocations_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint allocations_technician_org_fk foreign key (organization_id, technician_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocations_supervisor_org_fk foreign key (organization_id, supervisor_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocations_substitution_org_fk foreign key (substitution_for_id, organization_id) references public.professional_allocations(id, organization_id) on delete restrict,
  constraint allocations_dates_check check (end_date >= start_date),
  constraint allocations_shift_check check (shift_end is null or shift_start is null or shift_end > shift_start)
);

create table if not exists public.allocation_absences (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, absence_date date not null, reason text not null, replacement_user_id uuid, created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  constraint allocation_absences_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade,
  constraint allocation_absences_replacement_org_fk foreign key (organization_id, replacement_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_absence_unique unique (allocation_id, absence_date)
);

create table if not exists public.allocation_activities (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, activity_date date not null, title text not null, description text, hours numeric(10,2) not null default 0 check (hours >= 0), status text not null default 'planned' check (status in ('planned','performed','cancelled')), created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint allocation_activities_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade
);

create table if not exists public.allocation_occurrences (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, occurred_at timestamptz not null, occurrence_type text not null, severity text not null default 'normal' check (severity in ('low','normal','high','critical')), description text not null, status text not null default 'open' check (status in ('open','investigating','resolved','cancelled')), resolved_at timestamptz, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint allocation_occurrences_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade
);

create table if not exists public.allocation_monthly_competencies (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, competence_month date not null, planned_hours numeric(10,2) not null default 0 check (planned_hours >= 0), performed_hours numeric(10,2) not null default 0 check (performed_hours >= 0), status text not null default 'draft' check (status in ('draft','submitted','approved','closed','cancelled')), submitted_at timestamptz, approved_by uuid, closed_at timestamptz, notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint allocation_competencies_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade,
  constraint allocation_competency_unique unique (allocation_id, competence_month),
  constraint allocation_competency_approver_org_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict
);

create table if not exists public.allocation_change_history (
  id uuid primary key default gen_random_uuid(), allocation_id uuid not null, organization_id uuid not null, action text not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null default '{}'::jsonb,
  constraint allocation_history_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade
);

create index if not exists allocations_org_period_idx on public.professional_allocations(organization_id, technician_user_id, start_date, end_date, status);
create index if not exists allocation_absences_date_idx on public.allocation_absences(organization_id, absence_date);
create index if not exists allocation_activities_date_idx on public.allocation_activities(organization_id, allocation_id, activity_date);
create index if not exists allocation_occurrences_time_idx on public.allocation_occurrences(organization_id, allocation_id, occurred_at desc);
create index if not exists allocation_competencies_month_idx on public.allocation_monthly_competencies(organization_id, competence_month, status);

create or replace function public.prevent_closed_competency_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_allocation uuid; v_date date;
begin
  v_allocation := coalesce(new.allocation_id, old.allocation_id);
  v_date := coalesce(new.activity_date, (new.occurred_at at time zone 'UTC')::date, new.absence_date, old.activity_date, (old.occurred_at at time zone 'UTC')::date, old.absence_date);
  if exists (select 1 from public.allocation_monthly_competencies c where c.allocation_id = v_allocation and c.organization_id = coalesce(new.organization_id, old.organization_id) and c.status = 'closed' and date_trunc('month', c.competence_month) = date_trunc('month', v_date)) then
    raise exception using errcode='55000', message='Competência mensal fechada não pode ser alterada.';
  end if;
  return new;
end;
$$;
create or replace function public.prevent_closed_competency_row_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if (tg_op = 'UPDATE' and old.status = 'closed') or tg_op = 'DELETE' then
    raise exception using errcode='55000', message='Competência mensal fechada não pode ser alterada ou excluída.';
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists allocation_competency_closed_guard on public.allocation_monthly_competencies;
create trigger allocation_competency_closed_guard before update or delete on public.allocation_monthly_competencies for each row execute function public.prevent_closed_competency_row_change();
drop trigger if exists allocation_activity_closed_guard on public.allocation_activities;
create trigger allocation_activity_closed_guard before update on public.allocation_activities for each row execute function public.prevent_closed_competency_change();
drop trigger if exists allocation_occurrence_closed_guard on public.allocation_occurrences;
create trigger allocation_occurrence_closed_guard before update on public.allocation_occurrences for each row execute function public.prevent_closed_competency_change();
drop trigger if exists allocation_absence_closed_guard on public.allocation_absences;
create trigger allocation_absence_closed_guard before update on public.allocation_absences for each row execute function public.prevent_closed_competency_change();

alter table public.professional_allocations enable row level security;
alter table public.allocation_absences enable row level security;
alter table public.allocation_activities enable row level security;
alter table public.allocation_occurrences enable row level security;
alter table public.allocation_monthly_competencies enable row level security;
alter table public.allocation_change_history enable row level security;

do $$ declare t text; begin
  foreach t in array array['professional_allocations','allocation_absences','allocation_activities','allocation_occurrences','allocation_monthly_competencies','allocation_change_history'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;
