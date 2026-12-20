-- Both aggregates must share the reqs CTE. Restrict this write RPC to the operational scope.
-- Standalone reconciliation. The historical 094 must not replace the corrected RPC.
alter table public.implementations add column if not exists progress_metrics jsonb not null default '{}'::jsonb;
create index if not exists implementations_progress_metrics_idx
 on public.implementations(organization_id,updated_at desc) where status <> 'cancelled';

create or replace function public.recalculate_implementation_progress(p_implementation_id uuid)
returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_impl public.implementations%rowtype;
  v_metrics jsonb := '{}'::jsonb;
  v_clause_metrics jsonb := '{}'::jsonb;
  v_requirement_metrics jsonb := '{}'::jsonb;
  v_phase_progress jsonb := '{}'::jsonb;
  v_total numeric := 0;
  v_completed numeric := 0;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager','operational','consultant','project_manager']) then
    raise insufficient_privilege;
  end if;
  select * into v_impl from public.implementations
  where id=p_implementation_id and organization_id=v_org and status <> 'cancelled' and public.integral_client_scope(v_org,customer_id,null);
  if not found then raise exception using errcode='P0002', message='Implantação não encontrada.'; end if;

  with item_base as (
    select i.id, c.phase_id, i.requirement_id, i.execution_status, i.due_date,
      coalesce(nullif(i.default_weight, 0), 1)::numeric as weight,
      (i.execution_status in ('approved','completed')
        or exists (select 1 from public.implementation_item_responses r where r.implementation_id=i.implementation_id and r.item_id=i.id and r.status in ('approved','completed'))
        or (exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('cancelled','archived'))
          and not exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('done','cancelled','archived')))
        or (exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('cancelled','archived'))
          and not exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('approved','cancelled','archived')))
      ) as is_completed
    from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id
    where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived'
  ), overall as (
    select coalesce(sum(weight),0) as total_weight,
      coalesce(sum(weight) filter (where is_completed),0) as completed_weight,
      count(*)::numeric as total,
      count(*) filter (where is_completed)::numeric as completed,
      count(*) filter (where due_date < current_date and not is_completed and execution_status <> 'blocked')::numeric as overdue,
      count(*) filter (where execution_status='awaiting_customer')::numeric as awaiting_customer,
      count(*) filter (where execution_status in ('submitted','awaiting_consultant'))::numeric as awaiting_consultant,
      count(*) filter (where execution_status='needs_correction')::numeric as needs_correction,
      count(*) filter (where execution_status in ('approved','completed') or is_completed)::numeric as approved,
      count(*) filter (where execution_status='blocked')::numeric as blocked
    from item_base
  )
  select jsonb_build_object(
    'total', total, 'completed', completed, 'total_weight', total_weight, 'completed_weight', completed_weight,
    'progress', case when total_weight=0 then 0 else round(completed_weight*100/total_weight,2) end,
    'counts', jsonb_build_object('overdue',overdue,'awaiting_customer',awaiting_customer,'awaiting_consultant',awaiting_consultant,'needs_correction',needs_correction,'approved',approved,'blocked',blocked)
  ) into v_metrics from overall;

  with item_base as (
    select i.id, c.phase_id, i.requirement_id, i.execution_status, i.due_date,
      coalesce(nullif(i.default_weight, 0), 1)::numeric as weight,
      (i.execution_status in ('approved','completed')
        or exists (select 1 from public.implementation_item_responses r where r.implementation_id=i.implementation_id and r.item_id=i.id and r.status in ('approved','completed'))
        or (exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('cancelled','archived')) and not exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('done','cancelled','archived')))
        or (exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('cancelled','archived')) and not exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('approved','cancelled','archived')))
      ) as is_completed
    from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id
    where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived'
  ), phases as (
    select p.id, p.name, p.sort_order,
      count(b.id)::numeric as total, count(b.id) filter (where b.is_completed)::numeric as completed,
      coalesce(sum(b.weight),0) as total_weight, coalesce(sum(b.weight) filter (where b.is_completed),0) as completed_weight,
      count(b.id) filter (where b.due_date < current_date and not b.is_completed)::numeric as overdue,
      count(b.id) filter (where b.execution_status='awaiting_customer')::numeric as awaiting_customer,
      count(b.id) filter (where b.execution_status in ('submitted','awaiting_consultant'))::numeric as awaiting_consultant,
      count(b.id) filter (where b.execution_status='needs_correction')::numeric as needs_correction,
      count(b.id) filter (where b.execution_status='blocked')::numeric as blocked
    from public.implementation_phases p left join item_base b on b.phase_id=p.id
    where p.implementation_id=p_implementation_id and p.organization_id=v_org and p.status <> 'archived'
    group by p.id, p.name, p.sort_order
  )
  select coalesce(jsonb_object_agg(id, jsonb_build_object('id',id,'name',name,'total',total,'completed',completed,'total_weight',total_weight,'completed_weight',completed_weight,'progress',case when total_weight=0 then 0 else round(completed_weight*100/total_weight,2) end,'counts',jsonb_build_object('overdue',overdue,'awaiting_customer',awaiting_customer,'awaiting_consultant',awaiting_consultant,'needs_correction',needs_correction,'blocked',blocked))), '{}'::jsonb) into v_phase_progress from phases;

  with item_base as (
    select i.id, c.phase_id, i.requirement_id, i.execution_status, i.due_date,
      coalesce(nullif(i.default_weight, 0), 1)::numeric as weight,
      (i.execution_status in ('approved','completed') or exists (select 1 from public.implementation_item_responses r where r.implementation_id=i.implementation_id and r.item_id=i.id and r.status in ('approved','completed')) or (exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('cancelled','archived')) and not exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('done','cancelled','archived'))) or (exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('cancelled','archived')) and not exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('approved','cancelled','archived')))) as is_completed
    from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived'
  ), reqs as (
    select r.id, r.title, r.clause_id, count(b.id)::numeric total, count(b.id) filter (where b.is_completed)::numeric completed, coalesce(sum(b.weight),0) total_weight, coalesce(sum(b.weight) filter (where b.is_completed),0) completed_weight
    from public.implementation_requirements r left join item_base b on b.requirement_id=r.id where r.implementation_id=p_implementation_id and r.organization_id=v_org and r.status <> 'archived' group by r.id,r.title,r.clause_id
  ), clauses as (
    select c.id,c.title,c.phase_id,coalesce(sum(r.total),0) total,coalesce(sum(r.completed),0) completed,coalesce(sum(r.total_weight),0) total_weight,coalesce(sum(r.completed_weight),0) completed_weight
    from public.implementation_clauses c left join reqs r on r.clause_id=c.id where c.implementation_id=p_implementation_id and c.organization_id=v_org and c.status <> 'archived' group by c.id,c.title,c.phase_id
  )
  select (select coalesce(jsonb_object_agg(id,jsonb_build_object('id',id,'title',title,'phase_id',phase_id,'total',total,'completed',completed,'progress',case when total_weight=0 then 0 else round(completed_weight*100/total_weight,2) end)), '{}'::jsonb) from clauses),
         (select coalesce(jsonb_object_agg(id,jsonb_build_object('id',id,'title',title,'clause_id',clause_id,'total',total,'completed',completed,'progress',case when total_weight=0 then 0 else round(completed_weight*100/total_weight,2) end)), '{}') from reqs)
  into v_clause_metrics, v_requirement_metrics;
  v_metrics := v_metrics || jsonb_build_object('phases',v_phase_progress,'clauses',v_clause_metrics,'requirements',v_requirement_metrics);

  update public.implementations set progress=coalesce((v_metrics->>'progress')::numeric,0), phase_progress=v_phase_progress, progress_metrics=v_metrics || jsonb_build_object('phases',v_phase_progress), updated_at=now(), updated_by=coalesce(auth.uid(),updated_by) where id=p_implementation_id and organization_id=v_org returning * into v_impl;
  return v_impl;
end;
$$;

revoke all on function public.recalculate_implementation_progress(uuid) from public;
grant execute on function public.recalculate_implementation_progress(uuid) to authenticated;
