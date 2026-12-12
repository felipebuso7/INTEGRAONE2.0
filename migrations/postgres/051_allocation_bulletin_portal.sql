-- Fechamento dos apontamentos: vínculo explícito ao BM e leitura controlada pelo Portal.
-- Migration aditiva; não remove nem altera registros existentes.

alter table public.allocation_adjustments
  add column if not exists bulletin_id uuid;

do $$ begin
  alter table public.allocation_adjustments add constraint allocation_adjustments_bulletin_org_fk
    foreign key (bulletin_id, organization_id) references public.measurement_bulletins(id, organization_id) on delete restrict;
exception when duplicate_object then null; end $$;

create index if not exists allocation_adjustments_bulletin_idx
  on public.allocation_adjustments(organization_id, bulletin_id, status);

create or replace function public.link_allocation_adjustments_to_bulletin()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  update public.allocation_adjustments
     set bulletin_id = new.id, updated_at = now()
   where organization_id = new.organization_id
     and competency_id = new.competency_id
     and bulletin_id is null;
  return new;
end;
$$;

create trigger measurement_bulletin_allocation_link
after insert on public.measurement_bulletins
for each row execute function public.link_allocation_adjustments_to_bulletin();

create or replace function public.prevent_portal_attendance_internal_changes()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from public.customer_portal_members m where m.organization_id = new.organization_id and m.user_id = auth.uid() and m.status = 'active') then
    if old.allocation_id is distinct from new.allocation_id
      or old.organization_id is distinct from new.organization_id
      or old.work_date is distinct from new.work_date
      or old.attendance_status is distinct from new.attendance_status
      or old.planned_hours is distinct from new.planned_hours
      or old.worked_hours is distinct from new.worked_hours
      or old.additional_hours is distinct from new.additional_hours
      or old.replacement_user_id is distinct from new.replacement_user_id
      or old.reason is distinct from new.reason
      or old.document_path is distinct from new.document_path
      or old.recorded_by is distinct from new.recorded_by
      or old.manager_approved_by is distinct from new.manager_approved_by
      or old.manager_approved_at is distinct from new.manager_approved_at then
      raise exception using errcode='42501', message='O cliente só pode confirmar o apontamento autorizado.';
    end if;
    new.client_approved_by := auth.uid();
    new.client_approved_at := now();
  end if;
  return new;
end;
$$;

create trigger allocation_attendance_portal_guard
before update on public.allocation_attendance
for each row execute function public.prevent_portal_attendance_internal_changes();

do $$ begin
  create policy allocation_adjustments_portal_read on public.allocation_adjustments for select to authenticated
    using (status = 'approved' and exists (
      select 1 from public.professional_allocations a
      join public.customer_portal_members m on m.organization_id = a.organization_id and m.customer_id = a.customer_id and m.user_id = auth.uid() and m.status = 'active'
      where a.id = allocation_adjustments.allocation_id and a.organization_id = allocation_adjustments.organization_id
    ));
exception when duplicate_object then null; end $$;

do $$ begin
  create policy allocation_attendance_portal_read on public.allocation_attendance for select to authenticated
    using (exists (
      select 1 from public.professional_allocations a
      join public.customer_portal_members m on m.organization_id = a.organization_id and m.customer_id = a.customer_id and m.user_id = auth.uid() and m.status = 'active'
      where a.id = allocation_attendance.allocation_id and a.organization_id = allocation_attendance.organization_id
        and (allocation_attendance.client_approved_at is not null or m.role_key = 'manager')
    ));
exception when duplicate_object then null; end $$;

do $$ begin
  create policy allocation_attendance_portal_approve on public.allocation_attendance for update to authenticated
    using (exists (
      select 1 from public.professional_allocations a
      join public.customer_portal_members m on m.organization_id = a.organization_id and m.customer_id = a.customer_id and m.user_id = auth.uid() and m.status = 'active' and m.role_key = 'manager'
      where a.id = allocation_attendance.allocation_id and a.organization_id = allocation_attendance.organization_id
    ))
    with check (client_approved_by = auth.uid());
exception when duplicate_object then null; end $$;

comment on column public.allocation_adjustments.bulletin_id is 'BM persistido que consolidou o ajuste aprovado.';
