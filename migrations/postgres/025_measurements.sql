-- Medições e competências mensais. Não destrutiva; requer 017 e 024.

create table if not exists public.measurement_competencies (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null, contract_id uuid not null, project_id uuid not null, service_id uuid not null,
  competence_month date not null check (competence_month = date_trunc('month', competence_month)::date),
  status text not null default 'draft' check (status in ('draft','in_review','client_approved','contested','closed','cancelled')),
  total_quantity numeric(14,3) not null default 0 check (total_quantity >= 0), total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  notes text, submitted_by uuid, submitted_at timestamptz, reviewed_by uuid, reviewed_at timestamptz, approved_by uuid, approved_at timestamptz, closed_by uuid, closed_at timestamptz,
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint measurement_competencies_id_org_unique unique (id, organization_id),
  constraint measurement_competencies_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint measurement_competencies_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint measurement_competencies_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint measurement_competencies_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint measurement_competencies_unique unique (organization_id, contract_id, project_id, service_id, competence_month),
  constraint measurement_competencies_submitted_org_fk foreign key (organization_id, submitted_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_competencies_reviewed_org_fk foreign key (organization_id, reviewed_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_competencies_closed_org_fk foreign key (organization_id, closed_by) references public.organization_members(organization_id, user_id) on delete restrict
);

create table if not exists public.measurement_entries (
  id uuid primary key default gen_random_uuid(), competency_id uuid not null, organization_id uuid not null, activity_date date not null, description text not null,
  quantity numeric(14,3) not null check (quantity > 0), unit_value numeric(14,2) not null check (unit_value >= 0), adjustment_amount numeric(14,2) not null default 0,
  total_value numeric(14,2) not null check (total_value >= 0), idempotency_key text not null, performed_by uuid not null, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint measurement_entries_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete cascade,
  constraint measurement_entries_performed_org_fk foreign key (organization_id, performed_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_entries_idempotency_unique unique (organization_id, idempotency_key)
);

create table if not exists public.measurement_adjustments (
  id uuid primary key default gen_random_uuid(), competency_id uuid not null, organization_id uuid not null, amount numeric(14,2) not null, reason text not null,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  constraint measurement_adjustments_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete cascade
);

create table if not exists public.measurement_history (
  id uuid primary key default gen_random_uuid(), competency_id uuid not null, organization_id uuid not null, action text not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(), snapshot jsonb not null default '{}'::jsonb,
  constraint measurement_history_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete cascade
);

create index if not exists measurement_competencies_org_status_idx on public.measurement_competencies(organization_id, competence_month, status);
create index if not exists measurement_entries_competency_idx on public.measurement_entries(organization_id, competency_id, activity_date);
create index if not exists measurement_history_competency_idx on public.measurement_history(organization_id, competency_id, changed_at desc);

create or replace function public.measurement_recalculate_totals()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_id uuid := coalesce(new.competency_id, old.competency_id);
begin
  update public.measurement_competencies c set total_quantity = coalesce((select sum(e.quantity) from public.measurement_entries e where e.competency_id=v_id and e.organization_id=c.organization_id),0), total_amount = coalesce((select sum(e.total_value) from public.measurement_entries e where e.competency_id=v_id and e.organization_id=c.organization_id),0) + coalesce((select sum(a.amount) from public.measurement_adjustments a where a.competency_id=v_id and a.organization_id=c.organization_id),0), updated_at=now() where c.id=v_id;
  return coalesce(new, old);
end;
$$;
create or replace function public.measurement_closed_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from public.measurement_competencies c where c.id=coalesce(new.competency_id,old.competency_id) and c.organization_id=coalesce(new.organization_id,old.organization_id) and c.status='closed') then raise exception using errcode='55000', message='Competência encerrada não pode ser alterada.'; end if;
  return coalesce(new, old);
end;
$$;
create or replace function public.measurement_competency_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if old.organization_id <> new.organization_id or old.customer_id <> new.customer_id or old.contract_id <> new.contract_id or old.project_id <> new.project_id or old.service_id <> new.service_id or old.competence_month <> new.competence_month then
    raise exception using errcode='55000', message='Os vínculos da competência não podem ser alterados.';
  end if;
  if old.status = 'closed' then
    raise exception using errcode='55000', message='Competência encerrada não pode ser alterada.';
  end if;
  if old.status = 'client_approved' and new.status not in ('client_approved','closed') then
    raise exception using errcode='55000', message='Competência aprovada pelo cliente não pode retornar para edição.';
  end if;
  return new;
end;
$$;
drop trigger if exists measurement_competency_guard on public.measurement_competencies;
create trigger measurement_competency_guard before update on public.measurement_competencies for each row execute function public.measurement_competency_guard();
drop trigger if exists measurement_entries_totals on public.measurement_entries;
create trigger measurement_entries_totals after insert or update or delete on public.measurement_entries for each row execute function public.measurement_recalculate_totals();
drop trigger if exists measurement_entries_closed_guard on public.measurement_entries;
create trigger measurement_entries_closed_guard before insert or update or delete on public.measurement_entries for each row execute function public.measurement_closed_guard();
drop trigger if exists measurement_adjustments_totals on public.measurement_adjustments;
create trigger measurement_adjustments_totals after insert or update or delete on public.measurement_adjustments for each row execute function public.measurement_recalculate_totals();
drop trigger if exists measurement_adjustments_closed_guard on public.measurement_adjustments;
create trigger measurement_adjustments_closed_guard before insert or update or delete on public.measurement_adjustments for each row execute function public.measurement_closed_guard();

alter table public.measurement_competencies enable row level security;
alter table public.measurement_entries enable row level security;
alter table public.measurement_adjustments enable row level security;
alter table public.measurement_history enable row level security;
create policy measurements_member_read on public.measurement_competencies for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
create policy measurements_operation_write on public.measurement_competencies for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational']));
create policy measurement_entries_member_read on public.measurement_entries for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
create policy measurement_entries_operation_write on public.measurement_entries for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational']));
create policy measurement_adjustments_manager_write on public.measurement_adjustments for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager'])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager']));
create policy measurement_history_member_read on public.measurement_history for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
create policy measurement_history_member_insert on public.measurement_history for insert to authenticated with check (organization_id=public.active_org_id() and public.is_org_member(organization_id) and changed_by=auth.uid());
create policy measurement_history_portal_insert on public.measurement_history for insert to authenticated with check (changed_by=auth.uid() and exists (select 1 from public.measurement_competencies c join public.customer_portal_members m on m.organization_id=c.organization_id and m.customer_id=c.customer_id where c.id=measurement_history.competency_id and c.organization_id=measurement_history.organization_id and c.status='client_approved' and m.user_id=auth.uid() and m.status='active' and m.role_key='manager'));

create policy measurements_portal_approve on public.measurement_competencies for update to authenticated using (status in ('in_review','contested') and exists (select 1 from public.customer_portal_members m where m.organization_id=measurement_competencies.organization_id and m.customer_id=measurement_competencies.customer_id and m.user_id=auth.uid() and m.status='active' and m.role_key='manager')) with check (status in ('client_approved','contested'));
