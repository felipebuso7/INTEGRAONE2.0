-- Structured audits use the tenant tables from 115. The legacy journal remains readable.
alter table public.iso_audits add column audit_type text not null default 'internal'
  check (audit_type in ('internal','external')),
  add column certification_body text,
  add constraint iso_external_body_required check(audit_type='internal' or length(trim(coalesce(certification_body,'')))>=2);

create function public.iso_audit_operation(p_implementation uuid,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare actor uuid:=auth.uid(); org uuid:=public.active_org_id(); outcome jsonb;
declare imp public.implementations%rowtype; audit_row public.iso_audits%rowtype;
declare nc public.implementation_nonconformities%rowtype; pac public.implementation_action_plans%rowtype;
declare audit_ref uuid; item_ref uuid; owner_ref uuid; due date; field text; slot jsonb;
declare result_type text; revision_no int; entry_ref uuid; can_write boolean; can_verify boolean;
begin
  if actor is null or org is null then raise insufficient_privilege;end if;
  select * into strict imp from public.implementations where id=p_implementation and organization_id=org and archived_at is null and status<>'cancelled';
  can_write:=public.has_org_role(org,array['admin','manager']) or
    (public.has_org_role(org,array['consultant']) and (
      imp.responsible_user_id=actor or public.has_profile_scope(org,imp.customer_id,imp.project_id,null)
      or exists(select from public.implementation_assignments a where a.organization_id=org and a.implementation_id=imp.id
        and a.user_id=actor and a.status='active' and (a.starts_at is null or a.starts_at<=current_date) and (a.ends_at is null or a.ends_at>=current_date))));
  can_verify:=can_write;
  if not can_write and not (public.has_org_role(org,array['auditor']) and public.has_profile_scope(org,imp.customer_id,imp.project_id,null)) then
    raise insufficient_privilege;
  end if;
  if p_action='list' then
    return jsonb_build_object('canWrite',can_write,
      'audits',(select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc),'[]') from public.iso_audits a
        where a.organization_id=org and a.implementation_id=imp.id),
      'items',(select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'title',i.title) order by i.sort_order,i.id),'[]')
        from public.implementation_items i where i.organization_id=org and i.implementation_id=imp.id and i.status<>'archived' and i.execution_status<>'archived'),
      'people',(select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'name',coalesce(u.display_name,'Usuário sem nome'))),'[]')
        from public.organization_members m left join public.user_profiles u on u.user_id=m.user_id
        where m.organization_id=org and m.status='active'));
  end if;
  audit_ref:=nullif(p_data->>'audit','')::uuid;
  if p_action<>'create' then
    select * into strict audit_row from public.iso_audits where id=audit_ref and organization_id=org and implementation_id=imp.id;
  end if;
  if p_action='read' then
    return jsonb_build_object('audit',to_jsonb(audit_row),'canWrite',can_write,
      'plan',(select details from public.iso_audit_entries e where e.organization_id=org and e.audit_id=audit_ref and e.entry_kind='plan' order by e.revision desc limit 1),
      'entries',(select coalesce(jsonb_agg(to_jsonb(e) order by e.recorded_at,e.id),'[]') from public.iso_audit_entries e
        where e.organization_id=org and e.audit_id=audit_ref and e.entry_kind<>'plan'),
      'nc',(select coalesce(jsonb_agg(to_jsonb(nc_row)||jsonb_build_object('plans',coalesce((
         select jsonb_agg(to_jsonb(ap) order by ap.created_at) from public.implementation_action_plans ap
           where ap.organization_id=org and ap.implementation_id=imp.id and ap.nonconformity_id=nc_row.id
        ),'[]'))),'[]')
        from public.implementation_nonconformities nc_row where nc_row.organization_id=org and nc_row.implementation_id=imp.id
         and exists(select from public.iso_audit_entries e where e.organization_id=org and e.audit_id=audit_ref
           and e.entry_kind='finding' and e.details->>'nc'=nc_row.id::text)));
  end if;
  if not can_write or jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>24000 then raise insufficient_privilege;end if;
  perform pg_advisory_xact_lock(hashtextextended(imp.id::text,122));
  if p_action<>'create' and not exists(select from public.iso_audits a
    where a.id=audit_ref and a.organization_id=org and a.status not in ('closed','cancelled'))
    then raise check_violation using message='Esta auditoria já está encerrada ou cancelada.';end if;
  if p_action in ('create','plan') then
    foreach field in array array['title','objective','scope','criteria','methodology','team','leader','processes','resources','ppe','escort','auditeeSigner'] loop
      if length(trim(coalesce(p_data->>field,''))) not between 2 and 2000 then
        raise check_violation using message='Preencha os campos do plano de auditoria.';end if;
    end loop;
    if coalesce(p_data->>'auditType','') not in ('internal','external') or
       (p_data->>'auditType'='external' and length(trim(coalesce(p_data->>'certificationBody',''))) not between 2 and 240) then
      raise check_violation using message='Selecione o tipo e informe o organismo da auditoria externa.';end if;
    if jsonb_typeof(p_data->'schedule') is distinct from 'array' or jsonb_array_length(p_data->'schedule') not between 1 and 30 then
      raise check_violation using message='Inclua de 1 a 30 atividades no cronograma.';end if;
    for slot in select value from jsonb_array_elements(p_data->'schedule') loop
      if coalesce(slot->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(slot->>'time','') !~ '^([01]\d|2[0-3]):[0-5]\d$'
        or length(trim(coalesce(slot->>'activity',''))) not between 2 and 300
        or length(trim(coalesce(slot->>'auditee',''))) not between 2 and 200
        or length(trim(coalesce(slot->>'place',''))) not between 2 and 200
        then raise check_violation using message='Complete data, horário, atividade, auditado e local.';end if;
      perform (slot->>'date')::date;
    end loop;
    if p_action='create' then
      insert into public.iso_audits(organization_id,implementation_id,title,audit_type,certification_body,created_by)
      values(org,imp.id,trim(p_data->>'title'),p_data->>'auditType',nullif(trim(p_data->>'certificationBody'),''),actor) returning id into audit_ref;
    else
      if not exists(select from public.iso_audits where id=audit_ref and organization_id=org and status in ('draft','scheduled')) then raise check_violation;end if;
      update public.iso_audits set title=trim(p_data->>'title'),audit_type=p_data->>'auditType',
        certification_body=nullif(trim(p_data->>'certificationBody'),'') where id=audit_ref and organization_id=org;
    end if;
    select coalesce(max(revision),0)+1 into revision_no from public.iso_audit_entries where organization_id=org and audit_id=audit_ref and entry_kind='plan';
    insert into public.iso_audit_entries(organization_id,audit_id,entry_kind,entry_key,revision,details,actor)
      values(org,audit_ref,'plan',audit_ref,revision_no,p_data-'audit',actor);
  elsif p_action='finding' then
    result_type:=p_data->>'result';
    if result_type is null or result_type not in ('conformity','major','minor','opportunity','strength') then raise check_violation;end if;
    item_ref:=nullif(p_data->>'item','')::uuid;
    if not exists(select from public.implementation_items i where i.id=item_ref and i.implementation_id=imp.id and i.organization_id=org
      and i.status<>'archived' and i.execution_status<>'archived') then raise no_data_found;end if;
    foreach field in array array['fact','proof','sample','interviewee'] loop
      if length(trim(coalesce(p_data->>field,''))) not between 2 and 2000 then raise check_violation using message='Informe fato, evidência, amostra e entrevistado.';end if;
    end loop;
    if result_type in ('major','minor') then
      owner_ref:=nullif(p_data->>'owner','')::uuid;due:=nullif(p_data->>'due','')::date;
      if due is null or not exists(select from public.organization_members m where m.organization_id=org and m.user_id=owner_ref and m.status='active')
        then raise check_violation using message='Informe responsável ativo e prazo para a NC.';end if;
      insert into public.implementation_nonconformities(implementation_id,organization_id,item_id,title,description,severity,responsible_user_id,due_date,created_by,updated_by)
      values(imp.id,org,item_ref,left(trim(p_data->>'fact'),140),p_data->>'fact',result_type,owner_ref,due,actor,actor) returning * into nc;
    end if;
    insert into public.iso_audit_entries(organization_id,audit_id,entry_kind,details,actor)
      values(org,audit_ref,'finding',p_data-'audit'||jsonb_build_object('nc',nc.id),actor);
    update public.iso_audits set status='running' where id=audit_ref and organization_id=org and status in ('draft','scheduled');
  elsif p_action in ('pac','implement','verify') then
    select * into strict nc from public.implementation_nonconformities n
      where n.id=nullif(p_data->>'nc','')::uuid and n.organization_id=org and n.implementation_id=imp.id
      and exists(select from public.iso_audit_entries e where e.organization_id=org and e.audit_id=audit_ref and e.entry_kind='finding' and e.details->>'nc'=n.id::text)
      for update;
    if p_action='pac' then
      if nc.status not in ('open','in_treatment') or exists(select from public.implementation_action_plans ap
        where ap.organization_id=org and ap.implementation_id=imp.id and ap.nonconformity_id=nc.id and ap.status in ('planned','in_progress','pending_validation'))
        then raise check_violation using message='Já existe um plano em tratamento ou a NC está encerrada.';end if;
      foreach field in array array['correction','cause','action'] loop
        if length(trim(coalesce(p_data->>field,''))) not between 2 and 2000 then raise check_violation;end if;
      end loop;
      update public.implementation_nonconformities set containment=p_data->>'correction',root_cause=p_data->>'cause',
        corrective_action=p_data->>'action',status='in_treatment',updated_by=actor,updated_at=now() where id=nc.id;
      insert into public.implementation_action_plans(implementation_id,organization_id,nonconformity_id,title,action,responsible_user_id,due_date,created_by,updated_by)
        values(imp.id,org,nc.id,'Plano de ação corretiva',p_data->>'action',nc.responsible_user_id,nc.due_date,actor,actor);
    else
      select * into strict pac from public.implementation_action_plans ap where ap.id=nullif(p_data->>'pac','')::uuid
        and ap.organization_id=org and ap.implementation_id=imp.id and ap.nonconformity_id=nc.id for update;
      if length(trim(coalesce(p_data->>'proof',''))) not between 3 and 2000 then raise check_violation using message='Informe a evidência da ação.';end if;
      if p_action='implement' then
        if nc.status<>'in_treatment' or pac.status not in ('planned','in_progress') then raise check_violation;end if;
        update public.implementation_action_plans set status='pending_validation',completion_comment=p_data->>'proof',completed_by=actor,updated_by=actor,updated_at=now() where id=pac.id;
        update public.implementation_nonconformities set status='pending_validation',updated_by=actor,updated_at=now() where id=nc.id;
      else
        if not can_verify or pac.completed_by=actor then raise insufficient_privilege;end if;
        if nc.status<>'pending_validation' or pac.status<>'pending_validation'
           or coalesce(p_data->>'result','') not in ('effective','ineffective') then raise check_violation;end if;
        insert into public.iso_audit_entries(organization_id,audit_id,entry_kind,details,actor)
          values(org,audit_ref,'effectiveness',p_data-'audit',actor);
        update public.implementation_action_plans set status='completed',completed_at=now(),updated_by=actor,updated_at=now() where id=pac.id;
        update public.implementation_nonconformities set
          status=case when p_data->>'result'='effective' then 'resolved' else 'open' end,
          resolved_at=case when p_data->>'result'='effective' then now() end,
          resolved_by=case when p_data->>'result'='effective' then actor end,
          approval_status=case when p_data->>'result'='effective' then 'approved' else 'rejected' end,updated_by=actor,updated_at=now() where id=nc.id;
      end if;
    end if;
  else raise invalid_parameter_value;
  end if;
  insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
    values(imp.id,org,'audit',audit_ref,'audit_'||p_action,p_data,actor);
  return jsonb_build_object('id',audit_ref);
end $$;
revoke all on function public.iso_audit_operation(uuid,text,jsonb) from public,anon;
grant execute on function public.iso_audit_operation(uuid,text,jsonb) to authenticated;

