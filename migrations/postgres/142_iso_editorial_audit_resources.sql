-- Expand the existing versioned resource table. The keys, RLS and immutability
-- trigger from the catalogue remain the authority for existing and new records.
alter table public.gi_requirement_assets add constraint gi_assets_with_audit_resources
  check (kind in ('question','evidence','document','task','form_field','process',
    'interview_question','audit_question','objective_evidence','nonconformity')) not valid;
alter table public.gi_requirement_assets validate constraint gi_assets_with_audit_resources;
alter table public.gi_requirement_assets drop constraint gi_assets_with_form_field;

create function public.gi_save_audit_resource(p_data jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  model_id uuid := (p_data->>'model')::uuid;
  edition_id uuid := (p_data->>'edition')::uuid;
  node_id uuid := (p_data->>'parent')::uuid;
  resource_id uuid := nullif(p_data->>'id','')::uuid;
  resource_kind text := p_data->>'kind';
  resource_title text := trim(p_data->>'title');
  details jsonb;
  current_edition public.gi_editions%rowtype;
  current_model public.standards%rowtype;
begin
  if not public.gi_editor() then raise insufficient_privilege; end if;
  select * into strict current_model from public.standards
    where id=model_id and scope='global' and deleted_at is null for update;
  if current_model.status='archived' then raise check_violation; end if;
  select * into strict current_edition from public.gi_editions
    where id=edition_id and model=model_id for update;
  if current_edition.state <> 'draft' then raise check_violation; end if;
  if (p_data->>'lock')::int is distinct from current_edition.lock_number then
    raise serialization_failure;
  end if;
  if resource_kind is null or resource_kind not in ('process','interview_question','audit_question','objective_evidence','nonconformity')
    or not exists(select 1 from public.gi_nodes n where n.edition=edition_id and n.id=node_id) then
    raise check_violation;
  end if;

  details := jsonb_strip_nulls(jsonb_build_object(
    'description', nullif(trim(p_data->>'description'),''),
    'topic', case when resource_kind='objective_evidence' then nullif(trim(p_data->>'topic'),'') end,
    'causes', case when resource_kind='nonconformity' then nullif(trim(p_data->>'causes'),'') end,
    'actions', case when resource_kind='nonconformity' then nullif(trim(p_data->>'actions'),'') end,
    'closureEvidence', case when resource_kind='nonconformity' then nullif(trim(p_data->>'closureEvidence'),'') end
  ));
  if resource_kind<>'process' and not(details ? 'description') then
    raise check_violation using message='Preencha a descrição do recurso.';
  end if;
  if resource_kind='nonconformity' and not(details ?& array['causes','actions','closureEvidence']) then
    raise check_violation using message='Informe causa possível, ação corretiva sugerida e evidência de fechamento.';
  end if;
  if char_length(details::text)>4000 then
    raise check_violation using message='Reduza a descrição e as orientações do recurso.';
  end if;

  if resource_id is null then
    if exists(select 1 from public.gi_requirement_assets a where a.edition=edition_id and a.requirement=node_id
      and a.kind=resource_kind and lower(a.title)=lower(resource_title)) then raise unique_violation; end if;
    insert into public.gi_requirement_assets(edition,requirement,kind,title,instructions,position)
    select edition_id,node_id,resource_kind,resource_title,details::text,coalesce(max(position),0)+1
      from public.gi_requirement_assets where edition=edition_id and requirement=node_id and kind=resource_kind
    returning id into resource_id;
  else
    if exists(select 1 from public.gi_requirement_assets a where a.edition=edition_id and a.requirement=node_id
      and a.kind=resource_kind and a.id<>resource_id and lower(a.title)=lower(resource_title)) then raise unique_violation; end if;
    update public.gi_requirement_assets set title=resource_title,instructions=details::text
      where edition=edition_id and requirement=node_id and kind=resource_kind and id=resource_id;
    if not found then raise no_data_found; end if;
  end if;
  update public.gi_editions set lock_number=lock_number+1 where id=edition_id;
  insert into public.gi_log(model,edition,action,actor,details)
    values(model_id,edition_id,'audit_resource',auth.uid(),jsonb_build_object('title',resource_title,'kind',resource_kind,'id',resource_id,'node',node_id));
  return jsonb_build_object('id',model_id,'edition',edition_id,'node',node_id,'resource',resource_id);
end $$;
revoke all on function public.gi_save_audit_resource(jsonb) from public,anon;
grant execute on function public.gi_save_audit_resource(jsonb) to authenticated;
