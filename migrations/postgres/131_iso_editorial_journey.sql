-- D08: additions belong to drafts. The existing review gate remains in force.
alter table public.gi_nodes add column progress_weight numeric(8,3) not null default 1 check (progress_weight > 0 and progress_weight <= 10000);

create or replace function public.gi_catalog(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
 s public.standards%rowtype; v public.gi_editions%rowtype; n public.gi_nodes%rowtype;
 actor uuid:=auth.uid(); previous uuid; parent_kind text; op text:=p_action; ref record; linked boolean; asset record;
begin
 if not public.gi_editor() then raise insufficient_privilege; end if;
 if op='list' then
 return coalesce((
   select jsonb_agg(jsonb_build_object(
     'id',m.id,'code',m.code,'name',m.name,'status',m.status,
     'revision',e.revision,'edition_status',e.state,'phases',counts.phases,
     'requirements',counts.requirements,'complete',counts.complete,
     'updated_at',coalesce(recent.at,m.updated_at)
   ) order by m.name)
   from public.standards m
   left join lateral (
     select id,revision,state from public.gi_editions
     where model=m.id order by revision desc limit 1
   ) e on true
   left join lateral (
     select count(*) filter (where kind='phase' and enabled) phases,
       count(*) filter (where kind in ('requirement','subrequirement') and enabled) requirements,
       count(*) filter (where kind in ('requirement','subrequirement') and enabled
         and '' not in (trim(responsible),trim(evidence),trim(acceptance))) complete
     from public.gi_nodes where edition=e.id
   ) counts on true
   left join lateral (
     select max(occurred_at) at from public.gi_log where model=m.id
   ) recent on true
   where m.scope='global' and m.deleted_at is null
 ),'[]'::jsonb);
 end if;
 if op='create' then
 if nullif(trim(p_data->>'code'),'') is null or length(p_data->>'code')>80 then raise check_violation; end if;
 insert into public.standards(scope,code,name,status,created_by) values('global',upper(trim(p_data->>'code')),p_data->>'title','inactive',actor) returning * into s;
 insert into public.gi_editions(model,revision,title,kind,summary,source,edition_label,objective) values(s.id,1,s.name,p_data->>'kind',coalesce(p_data->>'summary',''),coalesce(p_data->>'source',''),coalesce(p_data->>'edition_label',''),coalesce(p_data->>'objective','')) returning * into v;
 else
 select * into strict s from public.standards where id=(p_data->>'model')::uuid and scope='global' and deleted_at is null for update;
 if op='get' then
 return jsonb_build_object('model',s,'versions',coalesce((select jsonb_agg(to_jsonb(x) order by revision desc) from public.gi_editions x where model=s.id),'[]'),
 'assets',coalesce((select jsonb_agg(to_jsonb(a) order by a.position) from public.gi_requirement_assets a join public.gi_editions e on e.id=a.edition where e.model=s.id),'[]'),
 'nodes',coalesce((select jsonb_agg(to_jsonb(a) order by position) from public.gi_nodes a join public.gi_editions b on b.id=a.edition where b.model=s.id),'[]'),
 'history',coalesce((select jsonb_agg(jsonb_build_object('action',action,'at',occurred_at,'revision',b.revision,'title',l.details->>'title') order by l.id desc)
 from public.gi_log l left join public.gi_editions b on l.edition=b.id where l.model=s.id),'[]'));
 end if;
 if s.status='archived' then raise check_violation; end if;
 if op in ('archive','deactivate','remove') then
 if op='remove' then
 if exists(select 1 from public.gi_editions e where e.model=s.id and (e.state<>'draft' or exists(select 1 from public.gi_nodes a where a.edition=e.id)))
 or exists(select 1 from public.standard_clauses where standard_id=s.id) then raise foreign_key_violation; end if;
 for ref in select table_name,column_name from information_schema.columns where table_schema='public' and column_name in ('standard_id','source_standard_id') and table_name not in ('standard_change_history','standard_phases') loop
 execute format('select exists(select 1 from public.%I where %I=$1)',ref.table_name,ref.column_name) into linked using s.id;
 if linked then raise foreign_key_violation; end if;
 end loop;
 end if;
 update public.standards set status=case when op='deactivate' then 'inactive' else 'archived' end,
 archived_at=case when op<>'deactivate' then now() end,deleted_at=case when op='remove' then now() end,updated_by=actor,updated_at=now() where id=s.id;
 update public.gi_editions set state='withdrawn' where model=s.id and state='published';
 elsif op='new' then
 insert into public.gi_editions(model,revision,title,kind) values(s.id,(select coalesce(max(revision),0)+1 from public.gi_editions where model=s.id),s.name,coalesce(p_data->>'kind','standard')) returning * into v;
 else
 select * into strict v from public.gi_editions where model=s.id and id=(p_data->>'edition')::uuid for update;
 if (p_data->>'lock')::int is distinct from v.lock_number then raise serialization_failure; end if;
 if op in ('duplicate','copy') then
 previous:=v.id;
 if op='copy' then
   if nullif(trim(p_data->>'code'),'') is null or length(p_data->>'code')>80 then raise check_violation; end if;
   insert into public.standards(scope,code,name,status,created_by)
   values('global',upper(trim(p_data->>'code')),trim(p_data->>'title'),'inactive',actor) returning * into s;
 end if;
 insert into public.gi_editions(model,revision,title,summary,kind,source,notice,notice_date,edition_label,objective)
 values(s.id,(select coalesce(max(revision),0)+1 from public.gi_editions where model=s.id),case when op='copy' then s.name else v.title end,v.summary,v.kind,v.source,v.notice,v.notice_date,v.edition_label,v.objective) returning * into v;
 insert into public.gi_nodes select (jsonb_populate_record(null::public.gi_nodes,to_jsonb(a)||jsonb_build_object('edition',v.id))).* from public.gi_nodes a where a.edition=previous;
 insert into public.gi_requirement_assets(edition,id,requirement,kind,title,instructions,position)
 select v.id,id,requirement,kind,title,instructions,position from public.gi_requirement_assets where edition=previous;
 elsif op='withdraw' and v.state='published' then
 update public.gi_editions set state='withdrawn' where id=v.id;
 update public.standards set status='inactive',updated_by=actor,updated_at=now() where id=s.id;
 elsif v.state<>'draft' then raise check_violation;
 elsif op='journey_defaults' then
   if v.kind<>'standard' then raise check_violation using message='Esta estrutura se aplica aos modelos de normas.'; end if;
   insert into public.gi_nodes(edition,kind,title,position)
   select v.id,'phase',base.name,coalesce((select max(position) from public.gi_nodes where edition=v.id and parent is null),0)+base.ord
   from unnest(array['Kickoff','Planejamento','Implantação','Pré-auditoria','Auditoria interna','Auditoria externa','Manutenção contínua'])
     with ordinality as base(name,ord)
   where not exists(select 1 from public.gi_nodes existing where existing.edition=v.id and existing.kind='phase' and lower(trim(existing.title))=lower(base.name));
 elsif op='audit_stages' then
   if not exists(select 1 from public.gi_nodes existing where existing.edition=v.id and existing.id=(p_data->>'parent')::uuid
     and existing.kind='phase' and lower(trim(existing.title))='auditoria externa')
   then raise check_violation using message='Selecione a fase Auditoria externa.'; end if;
   insert into public.gi_nodes(edition,parent,kind,title,position)
   select v.id,(p_data->>'parent')::uuid,'clause',base.name,
     coalesce((select max(position) from public.gi_nodes where edition=v.id and parent=(p_data->>'parent')::uuid),0)+base.ord
   from unnest(array['Stage 1','Stage 2']) with ordinality as base(name,ord)
   where not exists(select 1 from public.gi_nodes existing where existing.edition=v.id
     and existing.parent=(p_data->>'parent')::uuid and lower(trim(existing.title))=lower(base.name));
 elsif op='save' then
 update public.gi_editions set title=trim(p_data->>'title'),edition_label=coalesce(p_data->>'edition_label',v.edition_label),objective=coalesce(p_data->>'objective',v.objective),summary=p_data->>'summary',source=p_data->>'source',kind=p_data->>'kind',notice=p_data->>'notice',notice_date=nullif(p_data->>'notice_date','')::date where id=v.id;
 if s.status='inactive' then update public.standards set name=p_data->>'title' where id=s.id; end if;
 elsif op='asset' then
   if not exists(select from public.gi_nodes where edition=v.id and id=(p_data->>'parent')::uuid
     and kind in ('requirement','subrequirement')) then raise check_violation; end if;
   insert into public.gi_requirement_assets(edition,id,requirement,kind,title,position)
   values(v.id,coalesce(nullif(p_data->>'id','')::uuid,gen_random_uuid()),(p_data->>'parent')::uuid,
     p_data->>'kind',trim(p_data->>'title'),coalesce((select max(position)+1 from public.gi_requirement_assets
       where edition=v.id and requirement=(p_data->>'parent')::uuid and kind=p_data->>'kind'),1))
   on conflict(edition,id) do update set title=excluded.title
     where gi_requirement_assets.requirement=excluded.requirement and gi_requirement_assets.kind=excluded.kind;
   if not found then raise no_data_found; end if;
 elsif op='node' then
 n:=jsonb_populate_record(null::public.gi_nodes,p_data);
 n.progress_weight:=coalesce(n.progress_weight,1);
 n.edition:=v.id; n.id:=coalesce(n.id,gen_random_uuid());
 if n.parent is not null then select kind into strict parent_kind from public.gi_nodes where edition=v.id and id=n.parent; end if;
 if not coalesce(case n.kind when 'phase' then n.parent is null when 'clause' then parent_kind in ('phase','clause') when 'criterion' then parent_kind='phase'
 when 'requirement' then parent_kind in ('clause','criterion') when 'subrequirement' then parent_kind='requirement' when 'rite' then parent_kind='requirement' end,false) then raise check_violation; end if;
 if p_data->>'id' is not null and not exists(select 1 from public.gi_nodes where edition=v.id and id=n.id and kind=n.kind and parent is not distinct from n.parent) then raise no_data_found;end if;
 if n.kind in ('requirement','subrequirement','rite') then
 if n.dependency is not null and not exists(select 1 from public.gi_nodes where edition=v.id and id=n.dependency and kind in ('requirement','subrequirement','rite') and enabled) then raise check_violation;end if;
 if exists(with recursive chain as (select id,dependency from public.gi_nodes where edition=v.id and id=n.dependency union select a.id,a.dependency from public.gi_nodes a join chain b on a.id=b.dependency where a.edition=v.id) select 1 from chain where id=n.id) then raise check_violation;end if;
 else n.dependency:=null;end if;
 update public.gi_nodes set position=position+1 where edition=v.id and parent is not distinct from n.parent and id<>n.id and position>=n.position
 and exists(select 1 from public.gi_nodes a where a.edition=v.id and a.parent is not distinct from n.parent and a.position=n.position and a.id<>n.id);
 insert into public.gi_nodes select (n).* on conflict(edition,id) do update set
 title=n.title,summary=n.summary,interpretation=n.interpretation,position=n.position,enabled=n.enabled,mandatory=n.mandatory,
 evidence=n.evidence,deadline=n.deadline,frequency=n.frequency,responsible=n.responsible,response=n.response,source=n.source,note=n.note,acceptance=n.acceptance,approver=n.approver,dependency=n.dependency,choices=n.choices,progress_weight=n.progress_weight;
 elsif op='publish' then
 if not coalesce((p_data->>'reviewed')::boolean,false)
    or not coalesce((p_data->>'edition_confirmed')::boolean,false)
    or char_length(trim(coalesce(p_data->>'review_decision','')))<12
    or p_data->>'review_status' is null or p_data->>'review_status' not in ('resolved','accepted')
    or nullif(trim(v.edition_label),'') is null or nullif(trim(v.source),'') is null then
   raise check_violation using message='Informe edição, fonte e decisão da revisão humana.';
 end if;
 if p_data->>'review_status'='resolved' and exists(select from public.gi_nodes item
    where item.edition=v.id and item.enabled and item.note ilike '%A VALIDAR%') then
   raise check_violation using message='Há itens A VALIDAR ativos. Resolva ou registre a aceitação.';
 end if;
 if exists(select from public.gi_nodes item where item.edition=v.id and item.enabled
    and item.kind in ('requirement','subrequirement') and not exists(
      select from public.gi_requirement_assets a where a.edition=v.id and a.requirement=item.id and a.kind='question'
    )) then raise check_violation using message='Há requisitos ativos sem pergunta.';end if;
 if exists(
   select 1 from public.gi_nodes a
   join public.gi_nodes b on b.edition=a.edition and b.id=a.parent
   left join public.gi_nodes c on c.edition=b.edition and c.id=b.parent
   where a.edition=v.id and a.enabled and a.kind in ('requirement','subrequirement','rite')
   group by case when a.kind='requirement' then b.parent else c.parent end,lower(trim(a.title))
   having count(*)>1
 ) then raise unique_violation;end if;
 if nullif(trim(v.summary),'') is null or not exists(select 1 from public.gi_nodes where edition=v.id and enabled and kind='requirement')
 or exists(select 1 from public.gi_nodes a where a.edition=v.id and a.enabled and (
 (a.parent is not null and not exists(select 1 from public.gi_nodes b where b.edition=a.edition and b.id=a.parent and b.enabled))
 or (a.dependency is not null and not exists(select 1 from public.gi_nodes b where b.edition=a.edition and b.id=a.dependency and b.enabled))
 or (a.kind in ('phase','clause','criterion') and not exists(select 1 from public.gi_nodes b where b.edition=a.edition and b.parent=a.id and b.enabled))
 or (a.kind in ('requirement','subrequirement','rite') and (a.deadline is null or '' in (trim(a.summary),trim(a.interpretation),trim(a.source),trim(a.evidence),trim(a.responsible),trim(a.acceptance))
 or (a.response in ('selection','checklist') and trim(a.choices)=''))))) then raise check_violation;end if;
 update public.gi_editions set state='withdrawn' where model=s.id and state='published';
 update public.gi_editions set state='published',approved_by=actor,approved_at=now(),lock_number=lock_number+1 where id=v.id;
 update public.standards set name=v.title,description=v.summary,version=v.revision,status='active',updated_by=actor,updated_at=now() where id=s.id;
 else raise check_violation;end if;
 if op not in ('duplicate','copy','publish','withdraw') then update public.gi_editions set lock_number=lock_number+1 where id=v.id;end if;
 end if;
 end if;
 insert into public.gi_log(model,edition,action,actor,details) values(s.id,v.id,op,actor,case when op='node' then to_jsonb(n) else p_data end);
 return jsonb_build_object('id',s.id,'edition',v.id,'node',n.id);
end $$;

create or replace function public.gi_adopt(p_model uuid, p_revision integer) returns uuid language plpgsql security definer
set search_path=pg_catalog,public,pg_temp as $$
declare
 org uuid:=public.active_org_id(); actor uuid:=auth.uid(); v public.gi_editions%rowtype;
 s public.standards%rowtype; local_id uuid; ver uuid; a public.gi_nodes%rowtype; dest uuid;
 ids jsonb:='{}'; role_id uuid; validator_id uuid; base text; phase_key uuid; clause_path text;
begin
 if not exists(select 1 from public.organization_members where organization_id=org and user_id=actor and status='active' and coalesce(profile_key,role_key)='admin') then raise insufficient_privilege;end if;
 select * into strict s from public.standards where id=p_model and scope='global' and status='active' and deleted_at is null for update;
 select * into strict v from public.gi_editions where model=s.id and revision=p_revision and state='published';
 select standard_id into local_id from public.gi_adoptions where organization_id=org and edition=v.id;
 if found then return local_id;end if;
 insert into public.standards(organization_id,scope,code,name,description,version,created_by)
 values(org,'tenant',s.code||' · GI v'||v.revision,v.title,v.summary,v.revision,actor) returning id into local_id;
 update public.standard_phases set status='archived',archived_at=now() where standard_id=local_id;
 for a in
   with recursive tree as (
     select n.id,n.kind,n.position,0 as depth from public.gi_nodes n where n.edition=v.id and n.parent is null and n.enabled
     union all
     select n.id,n.kind,n.position,t.depth+1 from public.gi_nodes n join tree t on n.parent=t.id where n.edition=v.id and n.enabled
   )
   select n.* from tree t join public.gi_nodes n on n.edition=v.id and n.id=t.id
   order by t.depth,t.position,t.id
 loop
 if a.kind='phase' then
 insert into public.standard_phases(standard_id,standard_scope,organization_id,name,sort_order,created_by)
 values(local_id,'tenant',org,a.title,a.position,actor) returning id into dest;
 elsif a.kind in ('clause','criterion') then
 with recursive ancestors as (
   select n.id,n.parent,n.title,n.kind,0 as depth from public.gi_nodes n where n.edition=v.id and n.id=a.id
   union all
   select n.id,n.parent,n.title,n.kind,t.depth+1 from public.gi_nodes n join ancestors t on n.id=t.parent where n.edition=v.id
 )
 select (select id from ancestors where kind='phase'),
   (select string_agg(title,' › ' order by depth desc) from ancestors where kind<>'phase')
 into phase_key,clause_path;
 insert into public.standard_clauses(standard_id,standard_scope,organization_id,phase_id,title,sort_order,created_by)
 select local_id,'tenant',org,(ids->>phase_key::text)::uuid,clause_path,
   coalesce(max(sort_order),0)+1,actor from public.standard_clauses
 where standard_id=local_id and organization_id=org and phase_id=(ids->>phase_key::text)::uuid
 returning id into dest;
 else
 if a.kind='requirement' then
 insert into public.standard_requirements(standard_id,standard_scope,organization_id,clause_id,title,description,sort_order,created_by)
 values(local_id,'tenant',org,(ids->>a.parent::text)::uuid,a.title,a.summary,a.position,actor) returning id into dest;
 ids:=ids||jsonb_build_object('req'||a.id,dest);
 else dest:=(ids->>('req'||a.parent))::uuid;end if;
 insert into public.standard_roles(organization_id,code,name,created_by)
 values(org,'GI-'||md5(a.responsible),a.responsible,actor) on conflict(organization_id,code) do nothing;
 select id into strict role_id from public.standard_roles where organization_id=org and code='GI-'||md5(a.responsible) and name=a.responsible and status='active';
 validator_id:=null;
 if trim(a.approver)<>'' then
   insert into public.standard_roles(organization_id,code,name,created_by)
   values(org,'GI-'||md5(trim(a.approver)),trim(a.approver),actor) on conflict(organization_id,code) do nothing;
   select id into strict validator_id from public.standard_roles
   where organization_id=org and code='GI-'||md5(trim(a.approver)) and name=trim(a.approver) and status='active';
 end if;
 base:=case a.response when 'indicator' then 'number' when 'document_approval' then 'upload' when 'text_evidence' then 'text' when 'justification' then 'text' else a.response end;
 insert into public.standard_items(standard_id,standard_scope,organization_id,requirement_id,title,description,sort_order,response_type,response_kind,
 is_required,instructions,interpretation_internal,acceptance_criteria,evidence_required,expected_document,default_deadline_days,review_periodicity,
 default_responsible_role_id,validator_role_id,approval_required,validation_required,allows_external_link,checklist_schema,created_by,
 gi_response,gi_source,gi_node,gi_dependency,default_weight)
 values(local_id,'tenant',org,dest,a.title,a.summary,case when a.kind='requirement' then 1 else a.position+1 end,
 case base when 'selection' then 'select' when 'text' then 'text_long' when 'external_link' then 'text_long' else base end,base,
 a.mandatory,a.interpretation,a.interpretation,a.acceptance,a.response in ('text_evidence','document_approval','upload'),a.evidence,a.deadline,a.frequency,
 role_id,validator_id,(a.response='document_approval' or a.approver<>''),(a.response='document_approval' or a.approver<>''),base='external_link',
 case when base in ('selection','checklist') then to_jsonb(string_to_array(a.choices,chr(10))) else '[]'::jsonb end,actor,
 a.response,a.source,a.id,a.dependency,a.progress_weight) returning id into dest;
 insert into public.standard_expected_documents(standard_id,standard_scope,organization_id,item_id,title,is_required,instructions,created_by)
 values(local_id,'tenant',org,dest,a.evidence,a.mandatory and a.response in ('text_evidence','document_approval','upload'),a.acceptance,actor);
 insert into public.standard_template_tasks(standard_id,standard_scope,organization_id,item_id,title,is_required,instructions,default_deadline_days,created_by)
 values(local_id,'tenant',org,dest,a.title,a.mandatory,a.interpretation,a.deadline,actor);
 end if;
 ids:=ids||jsonb_build_object(a.id::text,dest);
 end loop;
 insert into public.standard_item_dependencies(organization_id,standard_scope,item_id,depends_on_item_id,created_by)
 select org,'tenant',(ids->>id::text)::uuid,(ids->>dependency::text)::uuid,actor from public.gi_nodes where edition=v.id and enabled and dependency is not null;
 insert into public.standard_versions(standard_id,organization_id,version,created_by) values(local_id,org,v.revision,actor) returning id into ver;
 perform public.publish_standard_model(local_id,ver);
 insert into public.gi_adoptions values(v.id,org,local_id,actor);
 return local_id;
end $$;
-- D08: compare revisions without changing the baseline or its evidence.
create function public.preview_iso_edition_update(p_implementation uuid,p_edition uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); impl public.implementations%rowtype;
  origin public.gi_editions%rowtype; target public.gi_editions%rowtype; result jsonb;
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  select * into strict impl from public.implementations where id=p_implementation and organization_id=org and archived_at is null;
  select e.* into origin from public.gi_adoptions a join public.gi_editions e on e.id=a.edition
  where a.standard_id=impl.source_standard_id and (a.organization_id=org or exists(
    select 1 from public.contracted_service_activations cs where cs.id=impl.activation_id and cs.organization_id=a.organization_id
      and cs.source_version_id is not null));
  if not found then raise check_violation using message='A origem editorial da implantação não está vinculada ao catálogo global.'; end if;
  if p_edition is null then
    return jsonb_build_object('currentRevision',origin.revision,'editions',coalesce((
      select jsonb_agg(jsonb_build_object('id',e.id,'revision',e.revision,'title',e.title) order by e.revision desc)
      from public.gi_editions e where e.model=origin.model and e.state='published' and e.revision>origin.revision
    ),'[]'));
  end if;
  select * into strict target from public.gi_editions where id=p_edition and model=origin.model and state='published';
  if target.revision<origin.revision then raise check_violation using message='Selecione a edição publicada da mesma norma.'; end if;

  with old_tree as (
    select id,to_jsonb(n)-'edition' data from public.gi_nodes n where edition=origin.id
  ), new_tree as (
    select id,to_jsonb(n)-'edition' data from public.gi_nodes n where edition=target.id
  ), diff as (
    select coalesce(o.id,n.id) id,coalesce(n.data,o.data)->>'kind' kind,
      coalesce(n.data,o.data)->>'title' title,
      case when o.id is null then 'added' when n.id is null then 'removed' else 'changed' end as status
    from old_tree o full join new_tree n using(id)
    where o.data is distinct from n.data
  )
  select jsonb_build_object('currentRevision',origin.revision,'targetRevision',target.revision,
      'changes',coalesce(jsonb_agg(to_jsonb(diff) order by kind,title,id),'[]'))
  into result from diff;
  return result;
end $$;
revoke all on function public.preview_iso_edition_update(uuid,uuid) from public,anon;
grant execute on function public.preview_iso_edition_update(uuid,uuid) to authenticated;

-- The legacy insert path still calls this trigger. Populate it from its source
-- row and leave dedicated snapshots to their provisioner.
create or replace function public.enrich_implementation_item_requirement_config()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if new.source_item_id is null or exists(
    select 1 from public.implementations where id=new.implementation_id and activation_id is not null
  ) then return new; end if;
  update public.implementation_items target set
    interpretation_internal=source.interpretation_internal,
    acceptance_criteria=source.acceptance_criteria,
    evidence_example=source.evidence_example,
    review_periodicity=source.review_periodicity,
    validation_required=source.validation_required,
    default_responsible_role_id=source.default_responsible_role_id,
    validator_role_id=source.validator_role_id,
    response_kind=coalesce(source.response_kind,case source.response_type
      when 'text_short' then 'text' when 'text_long' then 'text' when 'select' then 'selection'
      when 'approval' then 'confirmation' else source.response_type end),
    default_weight=source.default_weight,
    allows_external_link=source.allows_external_link,
    checklist_schema=source.checklist_schema,
    approval_required=source.approval_required
  from public.standard_items source
  where target.id=new.id and target.organization_id=new.organization_id
    and source.id=new.source_item_id and source.organization_id=new.organization_id;
  return new;
end $$;
