-- Execução operacional das implantações: estados por item, respostas, evidências
-- e progresso calculado no banco. Migration aditiva e não destrutiva.

alter table public.implementations
  add column if not exists progress numeric(5,2) not null default 0,
  add column if not exists phase_progress jsonb not null default '{}'::jsonb;

alter table public.implementation_items
  add column if not exists execution_status text not null default 'not_started',
  add column if not exists responsible_user_id uuid,
  add column if not exists due_date date,
  add column if not exists updated_by uuid;

do $$ begin
  alter table public.implementation_items add constraint implementation_items_execution_status_check
    check (execution_status in ('not_started','in_progress','awaiting_customer','awaiting_consultant','submitted','needs_correction','approved','completed','blocked','archived'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.implementation_items add constraint implementation_items_responsible_org_fk
    foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict;
exception when duplicate_object then null; end $$;

alter table public.implementation_documents
  add column if not exists storage_path text,
  add column if not exists file_name text,
  add column if not exists file_size bigint,
  add column if not exists mime_type text,
  add column if not exists uploaded_by uuid,
  add column if not exists uploaded_at timestamptz,
  add column if not exists reviewed_by uuid,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_comment text;

alter table public.implementation_item_responses
  add column if not exists reviewed_by uuid,
  add column if not exists reviewed_at timestamptz,
  add column if not exists updated_by uuid,
  add column if not exists rejection_reason text;

create index if not exists implementation_items_execution_status_idx
  on public.implementation_items(organization_id, implementation_id, execution_status);

create or replace function public.recalculate_implementation_progress(p_implementation_id uuid)
returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_total numeric := 0;
  v_done numeric := 0;
  v_phase_progress jsonb := '{}'::jsonb;
  v_impl public.implementations%rowtype;
begin
  select * into v_impl from public.implementations
  where id=p_implementation_id and organization_id=v_org and status <> 'cancelled';
  if not found then raise exception using errcode='P0002', message='Implantação não encontrada.'; end if;

  select count(*)::numeric,
    count(*) filter (where i.execution_status in ('approved','completed')
      or exists (select 1 from public.implementation_item_responses r where r.implementation_id=i.implementation_id and r.item_id=i.id and r.status in ('approved','completed'))
      or (exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status <> 'cancelled') and not exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('done','cancelled')))
      or (exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status <> 'cancelled') and not exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status <> 'approved')))
  into v_total, v_done
  from public.implementation_items i
  where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived';

  select coalesce(jsonb_object_agg(x.phase_id, jsonb_build_object(
    'name', x.phase_name, 'total', x.total, 'completed', x.completed,
    'progress', case when x.total=0 then 0 else round(x.completed * 100 / x.total, 2) end
  )), '{}'::jsonb) into v_phase_progress
  from (
    select p.id phase_id, p.name phase_name, count(i.id)::numeric total,
      count(i.id) filter (where i.execution_status in ('approved','completed')
        or exists (select 1 from public.implementation_item_responses r where r.implementation_id=i.implementation_id and r.item_id=i.id and r.status in ('approved','completed'))
        or (exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status <> 'cancelled') and not exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('done','cancelled')))
        or (exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status <> 'cancelled') and not exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status <> 'approved')))
      ::numeric completed
    from public.implementation_phases p
    left join public.implementation_clauses c on c.implementation_id=p.implementation_id and c.organization_id=p.organization_id and c.phase_id=p.id and c.status <> 'archived'
    left join public.implementation_requirements r on r.implementation_id=p.implementation_id and r.organization_id=p.organization_id and r.clause_id=c.id and r.status <> 'archived'
    left join public.implementation_items i on i.implementation_id=p.implementation_id and i.organization_id=p.organization_id and i.requirement_id=r.id and i.execution_status <> 'archived'
    where p.implementation_id=p_implementation_id and p.organization_id=v_org and p.status <> 'archived'
    group by p.id, p.name, p.sort_order
    order by p.sort_order
  ) x;

  update public.implementations set progress=case when v_total=0 then 0 else round(v_done * 100 / v_total, 2) end,
    phase_progress=v_phase_progress, updated_at=now(), updated_by=coalesce(auth.uid(), updated_by)
  where id=p_implementation_id and organization_id=v_org returning * into v_impl;
  return v_impl;
end;
$$;

create or replace function public.recalculate_implementation_progress_from_row()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  perform public.recalculate_implementation_progress(coalesce(new.implementation_id, old.implementation_id));
  return new;
end;
$$;

drop trigger if exists implementation_items_progress_after_change on public.implementation_items;
create trigger implementation_items_progress_after_change after insert or update on public.implementation_items
for each row execute function public.recalculate_implementation_progress_from_row();
drop trigger if exists implementation_tasks_progress_after_change on public.implementation_tasks;
create trigger implementation_tasks_progress_after_change after insert or update on public.implementation_tasks
for each row execute function public.recalculate_implementation_progress_from_row();
drop trigger if exists implementation_documents_progress_after_change on public.implementation_documents;
create trigger implementation_documents_progress_after_change after insert or update on public.implementation_documents
for each row execute function public.recalculate_implementation_progress_from_row();
drop trigger if exists implementation_responses_progress_after_change on public.implementation_item_responses;
create trigger implementation_responses_progress_after_change after insert or update on public.implementation_item_responses
for each row execute function public.recalculate_implementation_progress_from_row();
drop trigger if exists implementation_evidence_progress_after_change on public.implementation_evidence;
create trigger implementation_evidence_progress_after_change after insert or update on public.implementation_evidence
for each row execute function public.recalculate_implementation_progress_from_row();

revoke all on function public.recalculate_implementation_progress(uuid) from public;
grant execute on function public.recalculate_implementation_progress(uuid) to authenticated;

