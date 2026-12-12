-- Apontamentos operacionais e ajustes de alocação. Não destrutiva; requer 021 e 025.

create table if not exists public.allocation_attendance (
  id uuid primary key default gen_random_uuid(),
  allocation_id uuid not null,
  organization_id uuid not null,
  work_date date not null,
  attendance_status text not null check (attendance_status in ('present','absent','late','early_departure','substitution')),
  planned_hours numeric(10,2) not null default 0 check (planned_hours >= 0),
  worked_hours numeric(10,2) not null default 0 check (worked_hours >= 0),
  additional_hours numeric(10,2) not null default 0 check (additional_hours >= 0),
  replacement_user_id uuid,
  reason text,
  document_path text,
  recorded_by uuid not null references auth.users(id),
  manager_approved_by uuid,
  manager_approved_at timestamptz,
  client_approved_by uuid,
  client_approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint allocation_attendance_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade,
  constraint allocation_attendance_replacement_org_fk foreign key (organization_id, replacement_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_attendance_recorder_org_fk foreign key (organization_id, recorded_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_attendance_manager_org_fk foreign key (organization_id, manager_approved_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_attendance_client_org_fk foreign key (organization_id, client_approved_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_attendance_hours_check check (worked_hours + additional_hours >= 0),
  constraint allocation_attendance_unique unique (allocation_id, work_date)
);

create table if not exists public.allocation_adjustments (
  id uuid primary key default gen_random_uuid(),
  allocation_id uuid not null,
  organization_id uuid not null,
  competency_id uuid,
  adjustment_type text not null check (adjustment_type in ('client_credit','discount','compensation','unworked_hours','additional_service')),
  amount numeric(14,2) not null check (amount > 0),
  justification text not null,
  idempotency_key text not null default gen_random_uuid()::text,
  document_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_by uuid not null references auth.users(id),
  approved_by uuid,
  approved_at timestamptz,
  rejected_by uuid,
  rejected_at timestamptz,
  rejection_reason text,
  measurement_adjustment_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint allocation_adjustments_allocation_org_fk foreign key (allocation_id, organization_id) references public.professional_allocations(id, organization_id) on delete cascade,
  constraint allocation_adjustments_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete restrict,
  constraint allocation_adjustments_creator_org_fk foreign key (organization_id, created_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_adjustments_approver_org_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_adjustments_rejector_org_fk foreign key (organization_id, rejected_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint allocation_adjustments_idempotency_unique unique (organization_id, idempotency_key)
);

create index if not exists allocation_attendance_period_idx on public.allocation_attendance(organization_id, allocation_id, work_date);
create index if not exists allocation_adjustments_status_idx on public.allocation_adjustments(organization_id, allocation_id, status, created_at desc);

do $$ begin
  alter table public.measurement_adjustments add constraint measurement_adjustments_id_org_unique unique (id, organization_id);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.allocation_adjustments add constraint allocation_adjustments_measurement_fk
    foreign key (measurement_adjustment_id, organization_id) references public.measurement_adjustments(id, organization_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create or replace function public.approve_allocation_adjustment(p_adjustment_id uuid)
returns public.allocation_adjustments language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_adjustment public.allocation_adjustments;
  v_measurement_id uuid;
  v_amount numeric(14,2);
begin
  select * into v_adjustment from public.allocation_adjustments
    where id = p_adjustment_id and organization_id = public.active_org_id() for update;
  if not found then raise exception using errcode='P0002', message='Ajuste de alocação não encontrado.'; end if;
  if not public.has_org_role(v_adjustment.organization_id, array['admin','manager','finance']) then
    raise exception using errcode='42501', message='Apenas gestor ou financeiro pode aprovar o ajuste.';
  end if;
  if v_adjustment.status <> 'pending' then
    raise exception using errcode='55000', message='Este ajuste já foi processado.';
  end if;
  if v_adjustment.competency_id is null then
    raise exception using errcode='22023', message='Vincule o ajuste a uma medição antes da aprovação.';
  end if;
  if exists (select 1 from public.measurement_competencies c where c.id=v_adjustment.competency_id and c.organization_id=v_adjustment.organization_id and c.status in ('closed','cancelled')) then
    raise exception using errcode='55000', message='A medição vinculada já foi encerrada.';
  end if;
  v_amount := case when v_adjustment.adjustment_type in ('client_credit','discount','compensation','unworked_hours') then -v_adjustment.amount else v_adjustment.amount end;
  insert into public.measurement_adjustments (competency_id, organization_id, amount, reason, created_by)
    values (v_adjustment.competency_id, v_adjustment.organization_id, v_amount, v_adjustment.justification, auth.uid())
    returning id into v_measurement_id;
  update public.allocation_adjustments set status='approved', approved_by=auth.uid(), approved_at=now(), measurement_adjustment_id=v_measurement_id, updated_at=now() where id=v_adjustment.id returning * into v_adjustment;
  return v_adjustment;
end $$;

alter table public.allocation_attendance enable row level security;
alter table public.allocation_adjustments enable row level security;

do $$ begin
  create policy allocation_attendance_read_scoped on public.allocation_attendance for select to authenticated
    using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
exception when duplicate_object then null;
end $$;
do $$ begin
  create policy allocation_attendance_write_scoped on public.allocation_attendance for all to authenticated
    using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational']))
    with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational']));
exception when duplicate_object then null;
end $$;
do $$ begin
  create policy allocation_adjustments_read_scoped on public.allocation_adjustments for select to authenticated
    using (organization_id=public.active_org_id() and public.is_org_member(organization_id));
exception when duplicate_object then null;
end $$;
do $$ begin
  create policy allocation_adjustments_write_scoped on public.allocation_adjustments for insert to authenticated
    with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','operational','finance']));
exception when duplicate_object then null;
end $$;
do $$ begin
  create policy allocation_adjustments_update_scoped on public.allocation_adjustments for update to authenticated
    using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','finance']))
    with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['admin','manager','finance']));
exception when duplicate_object then null;
end $$;
