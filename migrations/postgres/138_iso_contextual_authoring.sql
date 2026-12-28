-- New editorial metadata defaults to the legacy behavior for existing models.
alter table public.gi_nodes
  add column audit_lead_days integer check(audit_lead_days is null or (audit_lead_days between 0 and 365 and kind in ('requirement','subrequirement'))),
  add column reference_code text not null default '' check(char_length(reference_code)<=100),
  add column rite_schedule jsonb not null default '{}' check (
    rite_schedule='{}'::jsonb or coalesce(kind='rite' and jsonb_typeof(rite_schedule)='object'
      and rite_schedule->>'anchor' in ('completion','fixed')
      and jsonb_typeof(rite_schedule->'noticeDays')='number'
      and rite_schedule->>'noticeDays' ~ '^[0-9]{1,3}$'
      and rite_schedule->>'output' in ('none','minutes','report'),false)
  );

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
     'revision',e.revision,'edition_label',e.edition_label,'edition_status',e.state,'phases',counts.phases,
     'requirements',counts.requirements,'complete',counts.complete,
     'updated_at',coalesce(recent.at,m.updated_at)
   ) order by m.name)
   from public.standards m
   left join lateral (
     select id,revision,state,edition_label from public.gi_editions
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
     and kind in ('requirement','subrequirement','rite')) then raise check_violation; end if;
   insert into public.gi_requirement_assets(edition,id,requirement,kind,title,instructions,position)
   values(v.id,coalesce(nullif(p_data->>'id','')::uuid,gen_random_uuid()),(p_data->>'parent')::uuid,
     p_data->>'kind',trim(p_data->>'title'),left(trim(coalesce(p_data->>'instructions','')),4000),coalesce((select max(position)+1 from public.gi_requirement_assets
       where edition=v.id and requirement=(p_data->>'parent')::uuid and kind=p_data->>'kind'),1))
   on conflict(edition,id) do update set title=excluded.title,instructions=excluded.instructions
     where gi_requirement_assets.requirement=excluded.requirement and gi_requirement_assets.kind=excluded.kind;
   if not found then raise no_data_found; end if;
 elsif op='node' then
 n:=jsonb_populate_record(null::public.gi_nodes,p_data);
 n.progress_weight:=coalesce(n.progress_weight,(select old_node.progress_weight from public.gi_nodes old_node where old_node.edition=v.id and old_node.id=n.id),1);
 n.rite_schedule:=coalesce(n.rite_schedule,(select old_node.rite_schedule from public.gi_nodes old_node where old_node.edition=v.id and old_node.id=n.id),'{}');
 n.reference_code:=coalesce(n.reference_code,(select old_node.reference_code from public.gi_nodes old_node where old_node.edition=v.id and old_node.id=n.id),'');
 n.audit_lead_days:=case when p_data?'audit_lead_days' then n.audit_lead_days else (select old_node.audit_lead_days from public.gi_nodes old_node where old_node.edition=v.id and old_node.id=n.id) end;
 n.edition:=v.id; n.id:=coalesce(n.id,gen_random_uuid());
 if n.parent is not null then select kind into strict parent_kind from public.gi_nodes where edition=v.id and id=n.parent; end if;
 if not coalesce(case n.kind when 'phase' then n.parent is null when 'clause' then parent_kind in ('phase','clause') when 'criterion' then parent_kind='phase'
 when 'requirement' then parent_kind in ('clause','criterion','phase') when 'subrequirement' then parent_kind='requirement' when 'rite' then parent_kind in ('requirement','phase') end,false) then raise check_violation; end if;
 if p_data->>'id' is not null and not exists(select 1 from public.gi_nodes where edition=v.id and id=n.id and kind=n.kind) then raise no_data_found;end if;
 if n.parent is not null and exists (
   with recursive ancestors as (
     select x.id,x.parent from public.gi_nodes x where x.edition=v.id and x.id=n.parent
     union
     select x.id,x.parent from public.gi_nodes x join ancestors t on t.parent=x.id where x.edition=v.id
   ) select 1 from ancestors where id=n.id
 ) then raise check_violation using message='Um item não pode ser movido para dentro de sua própria estrutura.';end if;
 if n.kind in ('requirement','subrequirement','rite') then
 if n.dependency is not null and not exists(select 1 from public.gi_nodes where edition=v.id and id=n.dependency and kind in ('requirement','subrequirement','rite') and enabled) then raise check_violation;end if;
 if exists(with recursive chain as (select id,dependency from public.gi_nodes where edition=v.id and id=n.dependency union select a.id,a.dependency from public.gi_nodes a join chain b on a.id=b.dependency where a.edition=v.id) select 1 from chain where id=n.id) then raise check_violation;end if;
 else n.dependency:=null;end if;
 update public.gi_nodes set position=position+1 where edition=v.id and parent is not distinct from n.parent and id<>n.id and position>=n.position
 and exists(select 1 from public.gi_nodes a where a.edition=v.id and a.parent is not distinct from n.parent and a.position=n.position and a.id<>n.id);
 insert into public.gi_nodes select (n).* on conflict(edition,id) do update set
 parent=n.parent,title=n.title,summary=n.summary,interpretation=n.interpretation,position=n.position,enabled=n.enabled,mandatory=n.mandatory,
 evidence=n.evidence,deadline=n.deadline,frequency=n.frequency,responsible=n.responsible,response=n.response,source=n.source,note=n.note,acceptance=n.acceptance,approver=n.approver,dependency=n.dependency,choices=n.choices,progress_weight=n.progress_weight,rite_schedule=n.rite_schedule,reference_code=n.reference_code,audit_lead_days=n.audit_lead_days;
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
   group by case when b.kind='phase' then b.id when a.kind='requirement' then b.parent else c.parent end,lower(trim(a.title))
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
 ids jsonb:='{}'; role_id uuid; validator_id uuid; base text; phase_key uuid; clause_path text; operational_group uuid;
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
 if exists(select from public.gi_nodes direct where direct.edition=v.id and direct.parent=a.id and direct.enabled and direct.kind in ('requirement','rite')) then
   insert into public.standard_clauses(standard_id,standard_scope,organization_id,phase_id,title,sort_order,created_by)
   values(local_id,'tenant',org,dest,'Atividades da fase',1,actor) returning id into operational_group;
   ids:=ids||jsonb_build_object('phase-operations-'||a.id,operational_group);
 end if;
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

 operational_group:=(ids->>('phase-operations-'||a.parent))::uuid;
 if a.kind='requirement' or operational_group is not null then
 insert into public.standard_requirements(standard_id,standard_scope,organization_id,clause_id,code,title,description,sort_order,created_by)
 values(local_id,'tenant',org,coalesce(operational_group,(ids->>a.parent::text)::uuid),nullif(a.reference_code,''),a.title,a.summary,a.position,actor) returning id into dest;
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
 insert into public.standard_items(standard_id,standard_scope,organization_id,requirement_id,code,title,description,sort_order,response_type,response_kind,
 is_required,instructions,interpretation_internal,acceptance_criteria,evidence_required,expected_document,default_deadline_days,review_periodicity,
 default_responsible_role_id,validator_role_id,approval_required,validation_required,allows_external_link,checklist_schema,created_by,
 gi_response,gi_source,gi_node,gi_dependency,default_weight)
 values(local_id,'tenant',org,dest,nullif(a.reference_code,''),a.title,a.summary,case when a.kind='requirement' or operational_group is not null then 1 else a.position+1 end,
 case base when 'selection' then 'select' when 'text' then 'text_long' when 'external_link' then 'text_long' else base end,base,
 a.mandatory,a.interpretation,a.interpretation,a.acceptance,a.response in ('text_evidence','document_approval','upload'),a.evidence,a.deadline,a.frequency,
 role_id,validator_id,(a.response='document_approval' or a.approver<>''),(a.response='document_approval' or a.approver<>''),base='external_link',
 case when base in ('selection','checklist') then to_jsonb(string_to_array(a.choices,chr(10))) else '[]'::jsonb end,actor,
 a.response,a.source,a.id,a.dependency,a.progress_weight) returning id into dest;
 insert into public.standard_expected_documents(standard_id,standard_scope,organization_id,item_id,title,is_required,instructions,created_by,sort_order)
 select local_id,'tenant',org,dest,title,a.mandatory,instructions,actor,material.position
 from public.gi_requirement_assets material where material.edition=v.id and material.requirement=a.id and material.kind='document'
 union all
 select local_id,'tenant',org,dest,a.evidence,a.mandatory and a.response in ('text_evidence','document_approval','upload'),a.acceptance,actor,1
 where not exists(select 1 from public.gi_requirement_assets material where material.edition=v.id and material.requirement=a.id and material.kind='document');
 insert into public.standard_template_tasks(standard_id,standard_scope,organization_id,item_id,title,is_required,instructions,default_deadline_days,created_by,sort_order)
 select local_id,'tenant',org,dest,title,a.mandatory,instructions,a.deadline,actor,material.position
 from public.gi_requirement_assets material where material.edition=v.id and material.requirement=a.id and material.kind='task'
 union all
 select local_id,'tenant',org,dest,a.title,a.mandatory,a.interpretation,a.deadline,actor,1
 where not exists(select 1 from public.gi_requirement_assets material where material.edition=v.id and material.requirement=a.id and material.kind='task');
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


-- A generated calendar event captures its schedule from the immutable edition
-- behind the implementation item. Manual calendar events keep existing rules.
alter table public.calendar_events
  add column iso_rite_schedule jsonb,
  add column iso_rite_previous_event uuid,
  add constraint calendar_iso_previous_event_fk foreign key(iso_rite_previous_event,organization_id)
    references public.calendar_events(id,organization_id);
create unique index calendar_iso_next_once on public.calendar_events(iso_rite_previous_event)
  where iso_rite_previous_event is not null;

create function public.snapshot_calendar_iso_rite() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if tg_op='UPDATE' then
    if new.iso_rite_schedule is distinct from old.iso_rite_schedule
      or new.iso_rite_previous_event is distinct from old.iso_rite_previous_event then
      raise check_violation using message='A configuração de origem do rito é imutável.';
    end if;
    return new;
  end if;
  if new.iso_rite_previous_event is not null and pg_trigger_depth()<2 then raise insufficient_privilege; end if;
  new.iso_rite_schedule:=null;
  if new.event_type='ritual' and new.implementation_task_id is not null then
    select n.rite_schedule||jsonb_build_object('frequency',n.frequency) into new.iso_rite_schedule
    from public.implementation_tasks t
    join public.implementation_items i on i.id=t.item_id and i.organization_id=t.organization_id and i.implementation_id=t.implementation_id
    join public.implementations imp on imp.id=i.implementation_id and imp.organization_id=i.organization_id
    left join public.contracted_service_activations act on act.id=imp.activation_id and act.environment_id=imp.organization_id
    join public.standard_items source on source.id=i.source_item_id and source.standard_id=imp.source_standard_id
      and source.organization_id=coalesce(act.organization_id,imp.organization_id)
    join public.gi_adoptions adoption on adoption.standard_id=source.standard_id and adoption.organization_id=source.organization_id
    join public.gi_nodes n on n.edition=adoption.edition and n.id=source.gi_node
    where t.id=new.implementation_task_id and t.organization_id=new.organization_id and t.implementation_id=new.implementation_id
      and n.kind='rite' and n.rite_schedule<>'{}';
    if new.iso_rite_schedule is not null then
      new.reminder_minutes:=(new.iso_rite_schedule->>'noticeDays')::integer*1440;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.snapshot_calendar_iso_rite() from public,anon,authenticated;

create trigger calendar_iso_rite_snapshot before insert or update on public.calendar_events
for each row execute function public.snapshot_calendar_iso_rite();

create function public.advance_calendar_iso_rite() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare cadence interval; planned timestamptz; anchor timestamptz; tz text:=coalesce(new.timezone,'America/Sao_Paulo');
begin
  if old.status='completed' or new.status<>'completed' or new.iso_rite_schedule is null then return new; end if;
  cadence:=case new.iso_rite_schedule->>'frequency' when 'monthly' then interval '1 month'
    when 'quarterly' then interval '3 months' when 'semiannual' then interval '6 months'
    when 'annual' then interval '1 year' end;
  if cadence is null then return new; end if;
  anchor:=coalesce(new.completed_at,now());
  if new.iso_rite_schedule->>'anchor'='fixed' then
    planned:=((new.starts_at at time zone tz)+cadence) at time zone tz;
  else
    planned:=((anchor at time zone tz)+cadence) at time zone tz;
  end if;
  insert into public.calendar_events(organization_id,title,event_type,starts_at,ends_at,timezone,client_id,
    implementation_id,implementation_task_id,phase_id,responsible_user_id,visibility_scope,client_visible,rite_type,
    location,meeting_url,description,notes,created_by,updated_by,iso_rite_previous_event)
  values(new.organization_id,new.title,'ritual',planned,planned+(new.ends_at-new.starts_at),tz,new.client_id,
    new.implementation_id,new.implementation_task_id,new.phase_id,new.responsible_user_id,new.visibility_scope,new.client_visible,new.rite_type,
    new.location,new.meeting_url,new.description,new.notes,auth.uid(),auth.uid(),new.id)
  on conflict(iso_rite_previous_event) where iso_rite_previous_event is not null do nothing;
  return new;
end $$;
revoke all on function public.advance_calendar_iso_rite() from public,anon,authenticated;
create trigger calendar_iso_rite_next after update of status on public.calendar_events
for each row execute function public.advance_calendar_iso_rite();

-- Bind pending preparation tasks to the first audit plan saved for them.
-- Later plan revisions move only unfinished tasks bound to that same audit.
alter table public.implementation_tasks
  add column preparation_audit_id uuid,
  add constraint implementation_preparation_audit_fk foreign key(organization_id,preparation_audit_id)
    references public.iso_audits(organization_id,id);

create function public.set_iso_preparation_due_dates() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare audit_day date;
begin
  if new.entry_kind<>'plan' then return new; end if;
  select min((slot->>'date')::date) into audit_day
    from jsonb_array_elements(new.details->'schedule') slot;
  if audit_day is null then return new; end if;

  update public.implementation_tasks t set
    due_date=audit_day-n.audit_lead_days,preparation_audit_id=new.audit_id
  from public.iso_audits audit
  join public.implementations imp on imp.id=audit.implementation_id and imp.organization_id=audit.organization_id
  join public.implementation_items i on i.implementation_id=imp.id and i.organization_id=imp.organization_id
  left join public.contracted_service_activations act on act.id=imp.activation_id and act.environment_id=imp.organization_id
  join public.standard_items source on source.id=i.source_item_id and source.standard_id=imp.source_standard_id
    and source.organization_id=coalesce(act.organization_id,imp.organization_id)
  join public.gi_adoptions adoption on adoption.standard_id=source.standard_id and adoption.organization_id=source.organization_id
  join public.gi_nodes n on n.edition=adoption.edition and n.id=source.gi_node
  where audit.id=new.audit_id and audit.organization_id=new.organization_id
    and n.audit_lead_days is not null and t.item_id=i.id
    and t.implementation_id=imp.id and t.organization_id=imp.organization_id
    and t.status in ('todo','in_progress','blocked')
    and (t.preparation_audit_id is null or t.preparation_audit_id=new.audit_id);
  return new;
end $$;
revoke all on function public.set_iso_preparation_due_dates() from public,anon,authenticated;
create trigger iso_preparation_plan_dates after insert on public.iso_audit_entries
for each row execute function public.set_iso_preparation_due_dates();
