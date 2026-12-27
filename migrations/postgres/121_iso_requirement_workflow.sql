-- Add the scope helpers needed by the ISO workflow and audit on installations without migration 075.
-- No existing policies are replaced here.
create or replace function public.has_profile_scope(
  target_org uuid,
  target_customer uuid default null,
  target_project uuid default null,
  target_site text default null
) returns boolean
language sql stable security definer set search_path = pg_catalog, public, pg_temp
as $$
  select public.has_org_role(target_org, array['admin','manager','operational'])
    or exists (
      select 1
        from public.organization_profile_assignments a
        join public.access_profiles p on p.code = a.profile_code and p.status = 'active'
       where a.organization_id = target_org
         and a.user_id = auth.uid()
         and a.status = 'active'
         and p.scope_mode in ('tenant','authorized_tenants')
    )
    or exists (
      select 1
        from public.organization_profile_assignments a
        join public.access_profiles p on p.code = a.profile_code and p.status = 'active'
        join public.organization_profile_assignment_scopes s
          on s.assignment_id = a.id and s.organization_id = a.organization_id
       where a.organization_id = target_org
         and a.user_id = auth.uid()
         and a.status = 'active'
         and p.scope_mode = 'assigned_records'
         and (
           (target_customer is not null and s.customer_id = target_customer)
           or (target_project is not null and s.project_id = target_project)
           or (target_site is not null and s.site_reference = target_site)
         )
    )
$$;

create or replace function public.has_profile_permission(
  target_org uuid,
  required_permission text,
  target_customer uuid default null,
  target_project uuid default null,
  target_site text default null
) returns boolean
language sql stable security definer set search_path = pg_catalog, public, pg_temp
as $$
  select exists (
    select 1
      from public.organization_profile_assignments a
      join public.access_profiles p on p.code = a.profile_code and p.status = 'active'
     where a.organization_id = target_org
       and a.user_id = auth.uid()
       and a.status = 'active'
       and p.permissions @> array[required_permission]::text[]
       and public.has_profile_scope(target_org, target_customer, target_project, target_site)
  )
$$;

revoke all on function public.has_profile_permission(uuid,text,uuid,uuid,text) from public, anon;
grant execute on function public.has_profile_permission(uuid,text,uuid,uuid,text) to authenticated;
revoke all on function public.has_profile_scope(uuid,uuid,uuid,text) from public, anon;
grant execute on function public.has_profile_scope(uuid,uuid,uuid,text) to authenticated;

alter table public.implementation_items add column applicability_decision text
  check (applicability_decision is null or length(trim(applicability_decision)) between 3 and 1000);

create function public.refresh_iso_required_progress(p_implementation_id uuid,v_org uuid)
returns public.implementations language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  v_impl public.implementations%rowtype;
  v_metrics jsonb := '{}'::jsonb;
  v_clause_metrics jsonb := '{}'::jsonb;
  v_requirement_metrics jsonb := '{}'::jsonb;
  v_phase_progress jsonb := '{}'::jsonb;
  v_total numeric := 0;
  v_completed numeric := 0;
begin
  select * into v_impl from public.implementations
  where id=p_implementation_id and organization_id=v_org and status <> 'cancelled';
  if not found then raise exception using errcode='P0002', message='Implantação não encontrada.'; end if;

  with item_base as (
    select i.id, c.phase_id, i.requirement_id, i.execution_status, i.due_date,
      coalesce(nullif(i.default_weight, 0), 1)::numeric as weight,
      (i.execution_status in ('approved','completed') and (not coalesce(i.evidence_required,false) or (select e.status from public.implementation_evidence e where e.organization_id=i.organization_id and e.implementation_id=i.implementation_id and e.item_id=i.id and e.status<>'archived' order by e.version desc,e.uploaded_at desc,e.id desc limit 1)='approved')) as is_completed
    from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id
    where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived' and i.status<>'archived' and i.is_required and i.applicability_decision is null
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
      (i.execution_status in ('approved','completed') and (not coalesce(i.evidence_required,false) or (select e.status from public.implementation_evidence e where e.organization_id=i.organization_id and e.implementation_id=i.implementation_id and e.item_id=i.id and e.status<>'archived' order by e.version desc,e.uploaded_at desc,e.id desc limit 1)='approved')) as is_completed
    from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id
    where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived' and i.status<>'archived' and i.is_required and i.applicability_decision is null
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
    from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=i.implementation_id and r.organization_id=i.organization_id join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=r.implementation_id and c.organization_id=r.organization_id where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.execution_status <> 'archived' and i.status<>'archived' and i.is_required and i.applicability_decision is null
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


revoke all on function public.refresh_iso_required_progress(uuid,uuid) from public,anon,authenticated;
create or replace function public.recalculate_implementation_progress(p_implementation_id uuid)
returns public.implementations
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id();
begin
 if auth.uid() is null or org is null or not public.has_org_role(org,array['admin','manager','operational','consultant','project_manager'])
   then raise insufficient_privilege;end if;
 if not exists(select from public.implementations i where i.id=p_implementation_id and i.organization_id=org
    and public.integral_client_scope(org,i.customer_id,null) and
    (public.has_org_role(org,array['admin','manager','operational']) or i.responsible_user_id=auth.uid()
      or public.has_profile_scope(org,i.customer_id,i.project_id,null)
      or exists(select from public.implementation_assignments a where a.organization_id=org and a.implementation_id=i.id
        and a.user_id=auth.uid() and a.status='active' and (a.starts_at is null or a.starts_at<=current_date)
        and (a.ends_at is null or a.ends_at>=current_date)))) then raise insufficient_privilege;end if;
 return public.refresh_iso_required_progress(p_implementation_id,org);
end $$;

create function public.iso_requirement_workflow(p_impl uuid,p_item uuid,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare actor uuid:=auth.uid();
declare imp public.implementations%rowtype;
declare target public.implementation_items%rowtype;
declare answer public.implementation_item_responses%rowtype;
declare file public.implementation_evidence%rowtype;
declare customer_member uuid;
declare customer_role text;
declare reviewer boolean;
declare internal_read boolean;
declare reason text:=trim(coalesce(p_data->>'comment',''));
declare link text:=trim(coalesce(p_data->>'link',''));
declare next_state text;
begin
  if actor is null then raise insufficient_privilege;end if;
  select * into strict imp from public.implementations where id=p_impl and archived_at is null and status<>'cancelled';
  select m.id,m.role_key into customer_member,customer_role from public.customer_portal_members m
    where m.id=public.portal_member_for_org(imp.organization_id) and m.customer_id=imp.customer_id;
  reviewer:=coalesce(imp.organization_id=public.active_org_id() and (
    public.has_org_role(imp.organization_id,array['admin','manager'])
    or (public.has_org_role(imp.organization_id,array['consultant','project_manager']) and (
      imp.responsible_user_id=actor or public.has_profile_scope(imp.organization_id,imp.customer_id,imp.project_id,null)
      or exists(select from public.implementation_assignments m where m.implementation_id=p_impl and m.organization_id=imp.organization_id
        and m.user_id=actor and m.status='active' and (m.starts_at is null or m.starts_at<=current_date) and (m.ends_at is null or m.ends_at>=current_date))
    ))
  ),false);
  internal_read:=reviewer or coalesce(imp.organization_id=public.active_org_id() and
    public.has_org_role(imp.organization_id,array['auditor']) and
    public.has_profile_scope(imp.organization_id,imp.customer_id,imp.project_id,null),false);
  if not internal_read and customer_member is null then raise insufficient_privilege;end if;
  if p_action<>'read' then
    perform pg_advisory_xact_lock(hashtextextended(p_impl::text,121));
  end if;
  select * into strict target from public.implementation_items
    where id=p_item and implementation_id=p_impl and organization_id=imp.organization_id
      and status<>'archived' and execution_status<>'archived';
  select * into answer from public.implementation_item_responses
    where implementation_id=p_impl and organization_id=imp.organization_id and item_id=p_item;
  select * into file from public.implementation_evidence where implementation_id=p_impl
    and organization_id=imp.organization_id and item_id=p_item and status<>'archived'
    order by version desc,uploaded_at desc,id desc limit 1;

  if p_action<>'read' then
    if length(reason)>1000 then raise check_violation;end if;
    if p_action='submit' then
      if not reviewer and (customer_member is null or customer_role='viewer') then raise insufficient_privilege;end if;
      if target.execution_status in ('approved','completed') or target.applicability_decision is not null
        then raise check_violation using message='Este requisito já tem decisão final.';end if;
      if length(trim(coalesce(p_data->>'answer',''))) not between 1 and 4000
         or length(link)>2000 or (link<>'' and (not target.allows_external_link or link !~ '^https?://[^[:space:]]+$'))
         then raise check_violation using message='Informe a resposta e confira se o link é permitido.';end if;
      insert into public.implementation_item_responses(implementation_id,organization_id,item_id,response,status,answered_by,answered_at,review_comment)
      values(p_impl,imp.organization_id,p_item,jsonb_build_object('answer',trim(p_data->>'answer'),'link',link,'comment',reason),'submitted',actor,now(),null)
      on conflict(implementation_id,item_id) do update set response=excluded.response,status='submitted',
        answered_by=actor,answered_at=now(),review_comment=null,updated_at=now();
      next_state:='submitted';
    elsif p_action in ('approve','return','not_applicable') then
      if not reviewer then raise insufficient_privilege;end if;
      if p_action<>'approve' and length(reason)<3 then raise check_violation using message='Informe a justificativa.';end if;
      if p_action='not_applicable' then
        if target.execution_status in ('approved','completed') or target.applicability_decision is not null then raise check_violation;end if;
        next_state:='not_started';
      else
        if target.applicability_decision is not null or target.execution_status not in ('submitted','awaiting_consultant')
          or answer.status is distinct from 'submitted' then raise check_violation using message='A resposta precisa estar em análise.';end if;
        if p_action='approve' and coalesce(target.evidence_required,false)
          and (file.id is null or file.status not in ('submitted','approved'))
          then raise check_violation using message='A evidência obrigatória precisa ser enviada.';end if;
        if file.id is not null and file.status='submitted' then
          update public.implementation_evidence set status=case p_action when 'approve' then 'approved' else 'rejected' end,
            reviewed_by=actor,reviewed_at=now(),review_comment=nullif(reason,'') where id=file.id;
        end if;
        update public.implementation_item_responses set status=case p_action when 'approve' then 'approved' else 'rejected' end,
          review_comment=nullif(reason,''),updated_at=now() where id=answer.id;
        next_state:=case p_action when 'approve' then 'approved' else 'needs_correction' end;
      end if;
    else raise invalid_parameter_value;
    end if;
    update public.implementation_items set execution_status=next_state,
      applicability_decision=case when p_action='not_applicable' then reason else applicability_decision end,
      updated_at=now(),updated_by=actor where id=p_item and implementation_id=p_impl and organization_id=imp.organization_id;
    insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
    values(p_impl,imp.organization_id,'item',p_item,'workflow_'||p_action,jsonb_build_object('comment',reason,'status',next_state),actor);
    perform public.refresh_iso_required_progress(p_impl,imp.organization_id);
    return jsonb_build_object('saved',true);
  end if;

  return jsonb_build_object(
    'status',target.execution_status,'applicability',target.applicability_decision,
    'owner',(select display_name from public.user_profiles where user_id=target.responsible_user_id),
    'deadline',target.due_date,'evidence',target.expected_document,'linkAllowed',target.allows_external_link,
    'canReview',reviewer,'canSubmit',reviewer or (customer_member is not null and customer_role<>'viewer'),
    'response',answer.response,'review',answer.review_comment,'responseStatus',answer.status,
    'files',(select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'name',e.file_name,'status',e.status,'version',e.version) order by e.uploaded_at desc),'[]')
      from public.implementation_evidence e where e.organization_id=imp.organization_id and e.implementation_id=p_impl and e.item_id=p_item and e.status<>'archived'),
    'questions',(select coalesce(jsonb_agg(q.question order by q.created_at,q.id),'[]') from public.implementation_questions q
      where q.organization_id=imp.organization_id and q.implementation_id=p_impl and q.item_id=p_item),
    'history',(select coalesce(jsonb_agg(to_jsonb(h)),'[]') from (
      select action,changed_at,after_state->>'comment' comment from public.implementation_history
      where organization_id=imp.organization_id and implementation_id=p_impl and entity_type='item' and entity_id=p_item and action like 'workflow_%'
      order by changed_at desc limit 30
    ) h),'progress',imp.progress,'metrics',imp.progress_metrics);
end $$;
revoke all on function public.iso_requirement_workflow(uuid,uuid,text,jsonb) from public,anon;
grant execute on function public.iso_requirement_workflow(uuid,uuid,text,jsonb) to authenticated;


-- Trigger context already comes from an authorized row mutation. Portal
-- writes must not be routed through the internal-only manual refresh.
create or replace function public.recalculate_implementation_progress_from_row()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  perform public.refresh_iso_required_progress(
    coalesce(new.implementation_id,old.implementation_id),coalesce(new.organization_id,old.organization_id));
  return new;
end $$;
