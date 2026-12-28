-- Fields are editorial assets, copied from the exact adoption into each item.
alter table public.gi_requirement_assets add constraint gi_assets_with_form_field
  check(kind in ('question','evidence','document','task','form_field')) not valid;
alter table public.gi_requirement_assets validate constraint gi_assets_with_form_field;
alter table public.gi_requirement_assets drop constraint gi_requirement_assets_supported_kind;
alter table public.implementation_items add column editorial_form jsonb not null default '[]'
  check (jsonb_typeof(editorial_form)='array');

create function public.validate_iso_form_field() returns trigger
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare cfg jsonb; option_text text;
begin
  if new.kind<>'form_field' then return new; end if;
  cfg:=new.instructions::jsonb;
  if not coalesce(jsonb_typeof(cfg)='object' and cfg->>'type' in ('text','select','multiple','date','number','checklist','attachment')
    and jsonb_typeof(cfg->'required')='boolean' and jsonb_typeof(cfg->'options')='array',false)
  then raise check_violation using message='Definição de campo inválida.'; end if;
  if cfg->>'type' in ('select','multiple','checklist') and jsonb_array_length(cfg->'options') not between 1 and 50 then
    raise check_violation using message='Informe entre 1 e 50 opções.';
  end if;
  if exists(select 1 from jsonb_array_elements(cfg->'options') value where jsonb_typeof(value)<>'string' or length(trim(value#>>'{}')) not between 1 and 200)
    or (select count(distinct value) from jsonb_array_elements(cfg->'options') value)<>jsonb_array_length(cfg->'options')
  then raise check_violation using message='As opções devem ser únicas e ter entre 1 e 200 caracteres.'; end if;
  if cfg->>'type'='attachment' and exists(select 1 from public.gi_requirement_assets a where a.edition=new.edition
    and a.requirement=new.requirement and a.id<>new.id and a.kind='form_field' and a.instructions::jsonb->>'type'='attachment')
  then raise check_violation using message='Use um campo de anexos por requisito.'; end if;
  return new;
end $$;
create trigger iso_form_field_validate before insert or update on public.gi_requirement_assets
for each row execute function public.validate_iso_form_field();

create function public.snapshot_iso_item_form() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare imp public.implementations%rowtype; source_org uuid; fields jsonb;
begin
  if new.source_item_id is null then return new; end if;
  select * into strict imp from public.implementations where id=new.implementation_id and organization_id=new.organization_id;
  source_org:=imp.organization_id;
  if imp.activation_id is not null then
    select organization_id into strict source_org from public.contracted_service_activations
    where id=imp.activation_id and environment_id=imp.organization_id and operational_customer_id=imp.customer_id;
  end if;
  select coalesce(jsonb_agg(a.instructions::jsonb||jsonb_build_object('id',a.id,'label',a.title) order by a.position,a.id),'[]')
  into fields
  from public.standard_items i
  join public.gi_adoptions adoption on adoption.organization_id=i.organization_id and adoption.standard_id=i.standard_id
  join public.gi_editions v on v.id=adoption.edition and v.state in ('published','withdrawn')
  join public.gi_requirement_assets a on a.edition=v.id and a.requirement=i.gi_node and a.kind='form_field'
  where i.id=new.source_item_id and i.standard_id=imp.source_standard_id and i.organization_id=source_org;
  new.editorial_form:=fields;
  return new;
end $$;
revoke all on function public.snapshot_iso_item_form() from public,anon,authenticated;
create trigger iso_item_editorial_form before insert on public.implementation_items
for each row execute function public.snapshot_iso_item_form();

create function public.validate_iso_form_submission(p_fields jsonb,p_answers jsonb,p_attached boolean) returns void
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare field jsonb; answer jsonb; field_type text; key text;
begin
  if jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>30000 then raise invalid_parameter_value; end if;
  for key in select jsonb_object_keys(p_answers) loop
    if not exists(select from jsonb_array_elements(p_fields) f where f->>'id'=key and f->>'type'<>'attachment')
      then raise invalid_parameter_value using message='Campo de formulário desconhecido.'; end if;
  end loop;
  for field in select value from jsonb_array_elements(p_fields) loop
    answer:=p_answers->(field->>'id');
    field_type:=field->>'type';
    if field_type='attachment' then
      if (field->>'required')::boolean and not p_attached then
        raise check_violation using message='Envie o anexo obrigatório.';
      end if;
      continue;
    end if;
    if answer is null or answer='null' or answer='""' or answer='[]' then
      if (field->>'required')::boolean then raise check_violation using message='Preencha: '||(field->>'label'); end if;
      continue;
    end if;
    if not coalesce(case field_type
      when 'text' then jsonb_typeof(answer)='string' and length(trim(answer#>>'{}')) between 1 and 4000
      when 'number' then jsonb_typeof(answer)='number'
      when 'date' then jsonb_typeof(answer)='string' and answer#>>'{}' ~ '^\d{4}-\d{2}-\d{2}$'
        and to_char((answer#>>'{}')::date,'YYYY-MM-DD')=answer#>>'{}'
      when 'select' then jsonb_typeof(answer)='string' and (field->'options') @> jsonb_build_array(answer)
      when 'multiple' then jsonb_typeof(answer)='array' and (field->'options') @> answer
      when 'checklist' then jsonb_typeof(answer)='array' and (field->'options') @> answer
      else false end,false) then raise check_violation using message='Resposta inválida: '||(field->>'label'); end if;
  end loop;
end $$;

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
        coalesce(file.status in ('submitted','approved'),false));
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
create function public.guard_iso_item_editorial_form() returns trigger
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
begin
  if new.editorial_form is distinct from old.editorial_form then
    raise check_violation using message='O formulário pertence à versão aplicada ao requisito.';
  end if;
  return new;
end $$;
create trigger iso_item_editorial_form_immutable before update of editorial_form on public.implementation_items
for each row execute function public.guard_iso_item_editorial_form();
