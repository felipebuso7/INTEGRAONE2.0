-- Gate publication on a named authenticated editor and the revision checklist.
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
 n.edition:=v.id; n.id:=coalesce(n.id,gen_random_uuid());
 if n.parent is not null then select kind into strict parent_kind from public.gi_nodes where edition=v.id and id=n.parent; end if;
 if not coalesce(case n.kind when 'phase' then n.parent is null when 'clause' then parent_kind='phase' when 'criterion' then parent_kind='phase'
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
 evidence=n.evidence,deadline=n.deadline,frequency=n.frequency,responsible=n.responsible,response=n.response,source=n.source,note=n.note,acceptance=n.acceptance,approver=n.approver,dependency=n.dependency,choices=n.choices;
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


create or replace function public.gi_import_catalog(p_model uuid,p_edition uuid,p_lock integer,p_digest text,p_rows jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare v public.gi_editions%rowtype;
declare r jsonb;
declare phase uuid; clause uuid; req uuid;
declare type_key text; column_key text; group_kind text;
declare inserted_count integer:=0;
begin
  if not public.gi_editor() then raise insufficient_privilege;end if;
  perform 1 from public.standards where id=p_model and scope='global'
    and status<>'archived' and deleted_at is null for update;
  if not found then raise no_data_found;end if;
  select * into strict v from public.gi_editions where id=p_edition and model=p_model for update;
  if v.state<>'draft' then raise check_violation;end if;
  group_kind:=case when v.kind='award' then 'criterion' else 'clause' end;
  if exists(select from public.gi_import_batches where edition=p_edition and digest=p_digest) then
    return jsonb_build_object('id',p_model,'edition',p_edition,'existing',true);
  end if;
  if v.lock_number is distinct from p_lock then raise serialization_failure;end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 500
    or length(p_rows::text)>2000000 then raise check_violation;end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(r) is distinct from 'object' or exists(select from jsonb_each_text(r) where length(value)>500)
      or length(trim(coalesce(r->>'fase',''))) not between 2 and 500
      or length(trim(coalesce(r->>'clausula',''))) not between 2 and 500
      or length(trim(coalesce(r->>'requisito',''))) not between 2 and 500
      then raise check_violation;end if;
    select id into phase from public.gi_nodes where edition=p_edition and kind='phase'
      and enabled and lower(trim(title))=lower(trim(r->>'fase')) order by position limit 1;
    if phase is null then
      insert into public.gi_nodes(edition,kind,title,position)
      select p_edition,'phase',trim(r->>'fase'),coalesce(max(position),0)+1 from public.gi_nodes
        where edition=p_edition and parent is null returning id into phase;
    end if;
    select id into clause from public.gi_nodes where edition=p_edition and kind=group_kind
      and parent=phase and enabled and lower(trim(title))=lower(trim(r->>'clausula')) order by position limit 1;
    if clause is null then
      insert into public.gi_nodes(edition,parent,kind,title,position)
      select p_edition,phase,group_kind,trim(r->>'clausula'),coalesce(max(position),0)+1 from public.gi_nodes
        where edition=p_edition and parent=phase returning id into clause;
    end if;
    if exists(select from public.gi_nodes where edition=p_edition and parent=clause
       and lower(trim(title))=lower(trim(r->>'requisito'))) then continue;end if;
    insert into public.gi_nodes(edition,parent,kind,title,position,summary,interpretation,evidence,
      responsible,approver,deadline,acceptance,source,note)
    select p_edition,clause,'requirement',trim(r->>'requisito'),coalesce(max(position),0)+1,
      coalesce(r->>'descricao',''),coalesce(r->>'descricao',''),coalesce(r->>'evidencia',''),
      coalesce(r->>'responsavel',''),coalesce(r->>'aprovador',''),nullif(r->>'prazo','')::integer,
      coalesce(r->>'aceite',''),coalesce(nullif(r->>'fonte',''),v.source),'A VALIDAR'
    from public.gi_nodes where edition=p_edition and parent=clause returning id into req;
    for type_key,column_key in select * from (values('question','pergunta'),('evidence','evidencia'),('document','documento')) as asset(kind,field) loop
      if nullif(trim(r->>column_key),'') is not null then
        insert into public.gi_requirement_assets(edition,requirement,kind,title,position)
        values(p_edition,req,type_key,trim(r->>column_key),1);
      end if;
    end loop;
    inserted_count:=inserted_count+1;
  end loop;
  insert into public.gi_import_batches(edition,digest,row_count,actor)
    values(p_edition,p_digest,jsonb_array_length(p_rows),auth.uid());
  update public.gi_editions set lock_number=lock_number+1 where id=p_edition;
  insert into public.gi_log(model,edition,action,actor,details)
    values(p_model,p_edition,'import',auth.uid(),jsonb_build_object('digest',p_digest,'added',inserted_count,'validation','A VALIDAR'));
  return jsonb_build_object('id',p_model,'edition',p_edition,'added',inserted_count,'existing',false);
end $$;
revoke all on function public.gi_import_catalog(uuid,uuid,integer,text,jsonb) from public,anon;
grant execute on function public.gi_import_catalog(uuid,uuid,integer,text,jsonb) to authenticated;
