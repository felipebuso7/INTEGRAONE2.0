-- A link references an existing private object. Review applies only to the target.
alter table public.implementation_evidence add constraint iso_evidence_id_org_unique unique(id,organization_id);
create table public.iso_evidence_references (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  implementation_id uuid not null,
  item_id uuid not null,
  evidence_id uuid not null,
  status text not null default 'submitted' check(status in ('submitted','approved','rejected')),
  linked_by uuid not null references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_comment text,
  created_at timestamptz not null default now(),
  unique(organization_id,item_id,evidence_id),
  foreign key(item_id,organization_id,implementation_id) references public.implementation_items(id,organization_id,implementation_id),
  foreign key(evidence_id,organization_id) references public.implementation_evidence(id,organization_id)
);
alter table public.iso_evidence_references enable row level security;
revoke all on public.iso_evidence_references from public,anon,authenticated;

create function public.iso_evidence_reference(p_impl uuid,p_item uuid,p_operation text,p_evidence uuid default null,p_comment text default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); actor uuid:=auth.uid(); imp public.implementations%rowtype; src public.implementation_evidence%rowtype; ref public.iso_evidence_references%rowtype; output jsonb;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_impl::text,121));
  select * into strict imp from public.implementations where id=p_impl and organization_id=org and archived_at is null and status<>'cancelled';
  if not exists(select 1 from public.implementation_items i where i.id=p_item and i.organization_id=org and i.implementation_id=p_impl
    and i.status<>'archived' and i.execution_status<>'archived') then raise no_data_found; end if;
  if p_operation='list' then
    return jsonb_build_object('available',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'name',e.file_name,'implementation',other.name)
      order by e.uploaded_at desc,e.id) from public.implementation_evidence e
      join public.implementations other on other.organization_id=e.organization_id and other.id=e.implementation_id
      where e.organization_id=org and other.customer_id=imp.customer_id and other.id<>p_impl
        and other.archived_at is null and other.status<>'cancelled' and e.status='approved'),'[]'),
      'links',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object('name',e.file_name) order by l.created_at,l.id)
        from public.iso_evidence_references l join public.implementation_evidence e on e.id=l.evidence_id and e.organization_id=l.organization_id
        where l.organization_id=org and l.implementation_id=p_impl and l.item_id=p_item),'[]'));
  end if;
  select e.* into strict src from public.implementation_evidence e
    join public.implementations other on other.organization_id=e.organization_id and other.id=e.implementation_id
  where e.id=p_evidence and e.organization_id=org and other.customer_id=imp.customer_id and other.id<>p_impl
    and other.archived_at is null and other.status<>'cancelled'
    and (p_operation='reject' or e.status='approved');
  if p_operation='link' then
    insert into public.iso_evidence_references(organization_id,implementation_id,item_id,evidence_id,linked_by)
    values(org,p_impl,p_item,src.id,actor)
    on conflict (organization_id,item_id,evidence_id) do nothing returning * into ref;
    if not found then
      select * into strict ref from public.iso_evidence_references where organization_id=org and item_id=p_item and evidence_id=src.id;
      return to_jsonb(ref);
    end if;
  elsif p_operation in ('approve','reject') then
    if length(trim(coalesce(p_comment,''))) not between 3 and 1000 then raise check_violation using message='Informe uma justificativa de 3 a 1000 caracteres.'; end if;
    update public.iso_evidence_references set status=case p_operation when 'approve' then 'approved' else 'rejected' end,
      reviewed_by=actor,reviewed_at=now(),review_comment=trim(p_comment)
    where organization_id=org and implementation_id=p_impl and item_id=p_item and evidence_id=src.id and status='submitted'
    returning * into strict ref;
  else raise invalid_parameter_value; end if;
  insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
  values(p_impl,org,'item',p_item,'evidence_reference_'||p_operation,to_jsonb(ref),actor);
  perform public.refresh_iso_required_progress(p_impl,org);
  return to_jsonb(ref);
end $$;
revoke all on function public.iso_evidence_reference(uuid,uuid,text,uuid,text) from public,anon;
grant execute on function public.iso_evidence_reference(uuid,uuid,text,uuid,text) to authenticated;

create function public.iso_has_approved_evidence_reference(p_org uuid,p_impl uuid,p_item uuid) returns boolean
language sql stable set search_path=pg_catalog,public,pg_temp as $$
  select exists(select 1 from public.iso_evidence_references r
    join public.implementation_evidence source on source.organization_id=r.organization_id and source.id=r.evidence_id
    join public.implementations source_impl on source_impl.organization_id=source.organization_id and source_impl.id=source.implementation_id
    where r.organization_id=p_org and r.implementation_id=p_impl and r.item_id=p_item and r.status='approved'
      and source.status='approved' and source_impl.archived_at is null and source_impl.status<>'cancelled')
$$;
revoke all on function public.iso_has_approved_evidence_reference(uuid,uuid,uuid) from public,anon,authenticated;

-- D06: aggregate each applicable requirement once and use the same completion
-- rule at all levels. Tasks and documents are prerequisites, not progress units.
create or replace function public.refresh_iso_required_progress(p_implementation_id uuid,v_org uuid)
returns public.implementations language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare result public.implementations%rowtype; metrics jsonb; phases jsonb; clauses jsonb; requirements jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_implementation_id::text,121));
  perform 1 from public.implementations where id=p_implementation_id and organization_id=v_org and status<>'cancelled';
  if not found then raise no_data_found using message='Implantação não encontrada.'; end if;

  with evidence_state as (
    select distinct on (item_id) item_id,status
    from public.implementation_evidence
    where implementation_id=p_implementation_id and organization_id=v_org and status<>'archived'
    order by item_id,version desc,uploaded_at desc,id desc
  ), applicable as (
    select i.requirement_id,c.id as clause_id,c.phase_id,
      greatest(coalesce(nullif(i.default_weight,0),1),1e-6) as weight,
      i.execution_status,i.due_date,
      (i.execution_status='approved' or (i.execution_status='completed' and
        (not (i.approval_required or i.validation_required) or exists(
          select 1 from public.implementation_item_responses a where a.organization_id=i.organization_id
            and a.implementation_id=i.implementation_id and a.item_id=i.id and a.status='approved'
        )))) and ((not coalesce(i.evidence_required,false) and not exists(select from jsonb_array_elements(i.editorial_form) f where f->>'type'='attachment' and (f->>'required')::boolean)) or coalesce(ev.status='approved',false) or public.iso_has_approved_evidence_reference(i.organization_id,i.implementation_id,i.id)) as done
    from public.implementation_items i
    join public.implementation_requirements r on (r.id,r.organization_id,r.implementation_id)=(i.requirement_id,i.organization_id,i.implementation_id)
    join public.implementation_clauses c on (c.id,c.organization_id,c.implementation_id)=(r.clause_id,i.organization_id,i.implementation_id)
    join public.implementation_phases p on (p.id,p.organization_id,p.implementation_id)=(c.phase_id,i.organization_id,i.implementation_id)
    left join evidence_state ev on ev.item_id=i.id
    where i.implementation_id=p_implementation_id and i.organization_id=v_org
      and i.status<>'archived' and i.execution_status<>'archived'
      and r.status<>'archived' and c.status<>'archived' and p.status<>'archived'
      and i.is_required and not (i.applicability_decision is not null and exists(
        select 1 from public.implementation_history h where h.organization_id=i.organization_id
          and h.implementation_id=i.implementation_id and h.entity_id=i.id and h.entity_type='item'
          and h.action='workflow_not_applicable' and h.after_state->>'comment'=i.applicability_decision
      ))
  ), by_requirement as (
    select requirement_id,clause_id,phase_id,max(weight) weight,bool_and(coalesce(done,false)) done,
      bool_or(due_date<current_date and not coalesce(done,false) and execution_status<>'blocked') overdue,
      bool_or(execution_status='awaiting_customer') awaiting_customer,
      bool_or(execution_status in ('submitted','awaiting_consultant')) awaiting_consultant,
      bool_or(execution_status='needs_correction') needs_correction,
      bool_or(execution_status='blocked') blocked
    from applicable group by requirement_id,clause_id,phase_id
  ), levels as (
    select case when grouping(phase_id)=1 then 'overall' when grouping(clause_id)=1 then 'phase'
      when grouping(requirement_id)=1 then 'clause' else 'requirement' end as level,
      phase_id,clause_id,requirement_id,
      count(*) total,count(*) filter(where done) completed,
      coalesce(sum(weight),0) total_weight,coalesce(sum(weight) filter(where done),0) completed_weight,
      count(*) filter(where overdue) overdue,count(*) filter(where awaiting_customer) awaiting_customer,
      count(*) filter(where awaiting_consultant) awaiting_consultant,count(*) filter(where needs_correction) needs_correction,
      count(*) filter(where blocked) blocked
    from by_requirement group by grouping sets ((),(phase_id),(phase_id,clause_id),(phase_id,clause_id,requirement_id))
  ), payload as (
    select *,jsonb_build_object('total',total,'completed',completed,'total_weight',total_weight,'completed_weight',completed_weight,
      'progress',coalesce(round(100*completed_weight/nullif(total_weight,0),2),0),
      'counts',jsonb_build_object('overdue',overdue,'awaiting_customer',awaiting_customer,'awaiting_consultant',awaiting_consultant,
        'needs_correction',needs_correction,'approved',completed,'blocked',blocked)) val
    from levels
  )
  select (select val from payload where level='overall'),
    (select coalesce(jsonb_object_agg(p.id,val||jsonb_build_object('id',p.id,'name',p.name)),'{}') from payload x
      join public.implementation_phases p on p.id=x.phase_id where level='phase'),
    (select coalesce(jsonb_object_agg(c.id,val||jsonb_build_object('id',c.id,'title',c.title,'phase_id',c.phase_id)),'{}') from payload x
      join public.implementation_clauses c on c.id=x.clause_id where level='clause'),
    (select coalesce(jsonb_object_agg(r.id,val||jsonb_build_object('id',r.id,'title',r.title,'clause_id',r.clause_id)),'{}') from payload x
      join public.implementation_requirements r on r.id=x.requirement_id where level='requirement')
  into metrics,phases,clauses,requirements;

  update public.implementations set progress=(metrics->>'progress')::numeric,phase_progress=phases,
    progress_metrics=metrics||jsonb_build_object('basis','required_applicable_requirements','phases',phases,'clauses',clauses,'requirements',requirements),
    updated_at=now(),updated_by=coalesce(auth.uid(),updated_by)
  where id=p_implementation_id and organization_id=v_org returning * into result;
  return result;
end $$;
revoke all on function public.refresh_iso_required_progress(uuid,uuid) from public,anon,authenticated;


create or replace function public.iso_requirement_workflow(p_impl uuid,p_item uuid,p_action text,p_data jsonb default '{}')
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
      if (target.editorial_form='[]'::jsonb and length(trim(coalesce(p_data->>'answer',''))) not between 1 and 4000)
         or length(coalesce(p_data->>'answer',''))>4000
         or length(link)>2000 or (link<>'' and (not target.allows_external_link or link !~ '^https?://[^[:space:]]+$'))
         then raise check_violation using message='Informe a resposta e confira se o link é permitido.';end if;
      perform public.validate_iso_form_submission(target.editorial_form,coalesce(p_data->'fields','{}'::jsonb),
        coalesce(file.status in ('submitted','approved'),false) or public.iso_has_approved_evidence_reference(imp.organization_id,p_impl,p_item));
      insert into public.implementation_item_responses(implementation_id,organization_id,item_id,response,status,answered_by,answered_at,review_comment)
      values(p_impl,imp.organization_id,p_item,jsonb_build_object('answer',trim(p_data->>'answer'),'link',link,'comment',reason,'fields',coalesce(p_data->'fields','{}'::jsonb)),'submitted',actor,now(),null)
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
        if p_action='approve' and (coalesce(target.evidence_required,false) or exists(select from jsonb_array_elements(target.editorial_form) f where f->>'type'='attachment' and (f->>'required')::boolean))
          and (file.id is null or file.status not in ('submitted','approved')) and not public.iso_has_approved_evidence_reference(imp.organization_id,p_impl,p_item)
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
    'fields',target.editorial_form,'response',answer.response,'review',answer.review_comment,'responseStatus',answer.status,
    'tasks',(select coalesce(jsonb_agg(jsonb_build_object('title',t.title,'status',t.status,'due_date',t.due_date) order by t.due_date,t.id),'[]')
      from public.implementation_tasks t where t.organization_id=imp.organization_id and t.implementation_id=p_impl
      and t.item_id=p_item and t.status not in ('cancelled','archived')),
    'documents',(select coalesce(jsonb_agg(jsonb_build_object('title',d.title,'status',d.status,'due_date',d.due_date) order by d.due_date,d.id),'[]')
      from public.implementation_documents d where d.organization_id=imp.organization_id and d.implementation_id=p_impl
      and d.item_id=p_item and d.status not in ('cancelled','archived')),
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
