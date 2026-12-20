-- Global editorial workflow. Grant membership only after GI verifies the organization and account.
create table public.gi_catalog_editors (
 organization_id uuid not null, user_id uuid not null,
 primary key(organization_id,user_id),
 foreign key(organization_id,user_id) references public.organization_members(organization_id,user_id) on delete cascade
);
create index gi_catalog_editor_user on public.gi_catalog_editors(user_id);
create function public.gi_editor() returns boolean language sql stable security definer
set search_path=pg_catalog,public,pg_temp as $$
 select exists(select 1 from public.gi_catalog_editors e join public.organization_members m using(organization_id,user_id)
 join public.organizations o on o.id=e.organization_id
 where e.organization_id=public.active_org_id() and e.user_id=auth.uid() and m.status='active' and o.status='active'
 and coalesce(m.profile_key,m.role_key)='admin')
$$;
create table public.gi_editions (
 id uuid primary key default gen_random_uuid(),
 model uuid not null references public.standards(id) on delete restrict,
 revision int not null check(revision>0),
 state text not null default 'draft' check(state in ('draft','published','withdrawn')),
 kind text not null default 'standard' check(kind in ('standard','award')),
 title text not null check(length(trim(title)) between 2 and 300),
 summary text not null default '', source text not null default '',
 notice text, notice_date date,
 approved_by uuid references auth.users(id), approved_at timestamptz,
 lock_number integer not null default 1,
 unique(model,revision), unique(id,model),
 check(state='draft' or (approved_by is not null and approved_at is not null and length(trim(source))>0
 and (kind='standard' or (nullif(trim(notice),'') is not null and notice_date is not null))))
);
create unique index gi_single_published on public.gi_editions(model) where state='published';
create unique index gi_single_draft on public.gi_editions(model) where state='draft';
-- Stable node keys across copies, local references within a revision.
create table public.gi_nodes (
 edition uuid not null references public.gi_editions(id), id uuid not null default gen_random_uuid(),
 parent uuid, dependency uuid, kind text not null check(kind in ('phase','clause','criterion','requirement','subrequirement')),
 title text not null check(length(trim(title)) between 2 and 500),
 summary text not null default '', interpretation text not null default '', evidence text not null default '',
 response text not null default 'text' check(response in ('text','number','date','selection','checklist','upload','external_link','text_evidence','document_approval','indicator','justification')),
 choices text not null default '', mandatory boolean not null default true,
 responsible text not null default '', deadline int check(deadline between 0 and 3650),
 frequency text not null default 'none' check(frequency in ('none','monthly','quarterly','semiannual','annual','custom')),
 position int not null check(position between 1 and 100000), enabled boolean not null default true,
 source text not null default '', note text not null default '', acceptance text not null default '',
 primary key(edition,id), foreign key(edition,parent) references public.gi_nodes(edition,id),
 foreign key(edition,dependency) references public.gi_nodes(edition,id),
 check((kind='phase')=(parent is null)),check(id<>parent and id<>dependency),
 unique nulls not distinct(edition,parent,position) deferrable initially deferred
);
create index gi_nodes_dependencies on public.gi_nodes(edition,dependency);
create table public.gi_adoptions (
 edition uuid not null references public.gi_editions(id), organization_id uuid not null references public.organizations(id),
 standard_id uuid not null unique references public.standards(id), adopted_by uuid not null references auth.users(id),
 primary key(organization_id,edition)
);
create index gi_adoptions_version on public.gi_adoptions(edition);
create table public.gi_log (
 id bigint generated always as identity primary key, model uuid not null references public.standards(id),
 edition uuid, action text not null, actor uuid references auth.users(id), occurred_at timestamptz not null default now(),
 details jsonb not null, foreign key(edition,model) references public.gi_editions(id,model)
);
create index gi_log_lookup on public.gi_log(model,id desc);
create index gi_log_edition on public.gi_log(edition);
do $$ declare t text; begin
 foreach t in array array['gi_catalog_editors','gi_editions','gi_nodes','gi_adoptions','gi_log'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy editors_read on public.%I for select to authenticated using(public.gi_editor())',t);
 end loop;
end $$;
-- Only allow the verified editorial team to see inactive global headers.
alter policy integral_internal_boundary on public.standards to authenticated
 using(organization_id=public.active_org_id() or (scope='global' and organization_id is null and (status='active' or public.gi_editor())))
 with check(organization_id=public.active_org_id() and scope='tenant');
create policy gi_read_guard on public.standards as restrictive for select to authenticated
 using(scope='tenant' or public.gi_editor() or (status='active' and deleted_at is null));
do $$ declare t text; begin
 foreach t in array array['standard_phases','standard_clauses','standard_requirements','standard_items','standard_template_tasks','standard_expected_documents'] loop
 execute format('create policy gi_structure_guard on public.%I as restrictive for select to authenticated using(standard_scope=''tenant'' or public.gi_editor())',t);
 end loop;
end $$;

-- Import only the seven reviewed baseline records from the original administrative batch.
insert into public.gi_editions(model,revision,title,summary,source)
select s.id,1,s.name,s.description,coalesce(substring(s.description from 'https://www[.]iso[.]org/standard/[a-zA-Z0-9./-]+'),'')
from public.standards s where s.scope='global' and s.status='inactive' and s.deleted_at is null
and exists(select 1 from public.standard_change_history h where h.standard_id=s.id and h.snapshot->>'origin'='G Integral - importação administrativa 2026-12-20');
insert into public.gi_nodes(edition,id,kind,title,position)
select e.id,p.id,'phase',p.name,p.sort_order from public.gi_editions e join public.standard_phases p on p.standard_id=e.model and p.standard_scope='global';
insert into public.gi_nodes(edition,id,parent,kind,title,position)
select e.id,c.id,c.phase_id,'clause',c.title,c.sort_order from public.gi_editions e join public.standard_clauses c on c.standard_id=e.model and c.standard_scope='global';
insert into public.gi_nodes(edition,id,parent,kind,title,position,summary,interpretation,response,mandatory,evidence,responsible,acceptance,source,note,deadline,frequency)
select e.id,r.id,r.clause_id,'requirement',r.title,r.sort_order,r.description,i.title,'upload',i.is_required,
 coalesce(i.expected_document,''),coalesce(substring(i.instructions from 'Perfil sugerido — ([^.]+)'),''),
 coalesce(i.instructions,''),e.source,coalesce(i.description,''),i.default_deadline_days,'custom'
from public.gi_editions e join public.standard_requirements r on r.standard_id=e.model and r.standard_scope='global'
join public.standard_items i on i.requirement_id=r.id and i.standard_id=e.model and i.standard_scope='global';
insert into public.gi_log(model,edition,action,details) select model,id,'import',to_jsonb(e) from public.gi_editions e;

create function public.gi_catalog(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
 s public.standards%rowtype; v public.gi_editions%rowtype; n public.gi_nodes%rowtype;
 actor uuid:=auth.uid(); previous uuid; parent_kind text; op text:=p_action; ref record; linked boolean;
begin
 if not public.gi_editor() then raise insufficient_privilege; end if;
 if op='list' then
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'code',code,'name',name,'status',status) order by name)
 from public.standards where scope='global' and deleted_at is null),'[]');
 end if;
 if op='create' then
 if nullif(trim(p_data->>'code'),'') is null or length(p_data->>'code')>80 then raise check_violation; end if;
 insert into public.standards(scope,code,name,status,created_by) values('global',upper(trim(p_data->>'code')),p_data->>'title','inactive',actor) returning * into s;
 insert into public.gi_editions(model,revision,title,kind) values(s.id,1,s.name,p_data->>'kind') returning * into v;
 else
 select * into strict s from public.standards where id=(p_data->>'model')::uuid and scope='global' and deleted_at is null for update;
 if op='get' then
 return jsonb_build_object('model',s,'versions',coalesce((select jsonb_agg(to_jsonb(x) order by revision desc) from public.gi_editions x where model=s.id),'[]'),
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
 if op='duplicate' then
 previous:=v.id;
 insert into public.gi_editions(model,revision,title,summary,kind,source,notice,notice_date)
 values(s.id,(select max(revision)+1 from public.gi_editions where model=s.id),v.title,v.summary,v.kind,v.source,v.notice,v.notice_date) returning * into v;
 insert into public.gi_nodes select (jsonb_populate_record(null::public.gi_nodes,to_jsonb(a)||jsonb_build_object('edition',v.id))).* from public.gi_nodes a where a.edition=previous;
 elsif op='withdraw' and v.state='published' then
 update public.gi_editions set state='withdrawn' where id=v.id;
 update public.standards set status='inactive',updated_by=actor,updated_at=now() where id=s.id;
 elsif v.state<>'draft' then raise check_violation;
 elsif op='save' then
 update public.gi_editions set title=trim(p_data->>'title'),summary=p_data->>'summary',source=p_data->>'source',kind=p_data->>'kind',notice=p_data->>'notice',notice_date=nullif(p_data->>'notice_date','')::date where id=v.id;
 if s.status='inactive' then update public.standards set name=p_data->>'title' where id=s.id; end if;
 elsif op='node' then
 n:=jsonb_populate_record(null::public.gi_nodes,p_data);
 n.edition:=v.id; n.id:=coalesce(n.id,gen_random_uuid());
 if n.parent is not null then select kind into strict parent_kind from public.gi_nodes where edition=v.id and id=n.parent; end if;
 if not coalesce(case n.kind when 'phase' then n.parent is null when 'clause' then parent_kind='phase' when 'criterion' then parent_kind='phase'
 when 'requirement' then parent_kind in ('clause','criterion') when 'subrequirement' then parent_kind='requirement' end,false) then raise check_violation; end if;
 if p_data->>'id' is not null and not exists(select 1 from public.gi_nodes where edition=v.id and id=n.id and kind=n.kind and parent is not distinct from n.parent) then raise no_data_found;end if;
 if n.kind in ('requirement','subrequirement') then
 if n.dependency is not null and not exists(select 1 from public.gi_nodes where edition=v.id and id=n.dependency and kind in ('requirement','subrequirement') and enabled) then raise check_violation;end if;
 if exists(with recursive chain as (select id,dependency from public.gi_nodes where edition=v.id and id=n.dependency union select a.id,a.dependency from public.gi_nodes a join chain b on a.id=b.dependency where a.edition=v.id) select 1 from chain where id=n.id) then raise check_violation;end if;
 else n.dependency:=null;end if;
 update public.gi_nodes set position=position+1 where edition=v.id and parent is not distinct from n.parent and id<>n.id and position>=n.position
 and exists(select 1 from public.gi_nodes a where a.edition=v.id and a.parent is not distinct from n.parent and a.position=n.position and a.id<>n.id);
 insert into public.gi_nodes select (n).* on conflict(edition,id) do update set
 title=n.title,summary=n.summary,interpretation=n.interpretation,position=n.position,enabled=n.enabled,mandatory=n.mandatory,
 evidence=n.evidence,deadline=n.deadline,frequency=n.frequency,responsible=n.responsible,response=n.response,source=n.source,note=n.note,acceptance=n.acceptance,dependency=n.dependency,choices=n.choices;
 elsif op='publish' then
 if exists(
   select 1 from public.gi_nodes a
   join public.gi_nodes b on b.edition=a.edition and b.id=a.parent
   left join public.gi_nodes c on c.edition=b.edition and c.id=b.parent
   where a.edition=v.id and a.enabled and a.kind in ('requirement','subrequirement')
   group by case when a.kind='requirement' then b.parent else c.parent end,lower(trim(a.title))
   having count(*)>1
 ) then raise unique_violation;end if;
 if nullif(trim(v.summary),'') is null or not exists(select 1 from public.gi_nodes where edition=v.id and enabled and kind='requirement')
 or exists(select 1 from public.gi_nodes a where a.edition=v.id and a.enabled and (
 (a.parent is not null and not exists(select 1 from public.gi_nodes b where b.edition=a.edition and b.id=a.parent and b.enabled))
 or (a.dependency is not null and not exists(select 1 from public.gi_nodes b where b.edition=a.edition and b.id=a.dependency and b.enabled))
 or (a.kind in ('phase','clause','criterion') and not exists(select 1 from public.gi_nodes b where b.edition=a.edition and b.parent=a.id and b.enabled))
 or (a.kind in ('requirement','subrequirement') and (a.deadline is null or '' in (trim(a.summary),trim(a.interpretation),trim(a.source),trim(a.evidence),trim(a.responsible),trim(a.acceptance))
 or (a.response in ('selection','checklist') and trim(a.choices)=''))))) then raise check_violation;end if;
 update public.gi_editions set state='withdrawn' where model=s.id and state='published';
 update public.gi_editions set state='published',approved_by=actor,approved_at=now() where id=v.id;
 update public.standards set name=v.title,description=v.summary,version=v.revision,status='active',updated_by=actor,updated_at=now() where id=s.id;
 else raise check_violation;end if;
 if op<>'duplicate' then update public.gi_editions set lock_number=lock_number+1 where id=v.id;end if;
 end if;
 end if;
 insert into public.gi_log(model,edition,action,actor,details) values(s.id,v.id,op,actor,case when op='node' then to_jsonb(n) else p_data end);
 return jsonb_build_object('id',s.id,'edition',v.id);
end $$;
revoke all on function public.gi_catalog(text,jsonb) from public;
grant execute on function public.gi_catalog(text,jsonb) to authenticated;
-- Preserve the editorial response type alongside the legacy execution type in each snapshot.
alter table public.standard_items add column gi_response text, add column gi_source text,
 add column gi_node uuid, add column gi_dependency uuid;
-- One local copy per organization and publication. Existing contracts retain their snapshot.
create function public.gi_adopt(p_model uuid, p_revision integer) returns uuid language plpgsql security definer
set search_path=pg_catalog,public,pg_temp as $$
declare
 org uuid:=public.active_org_id(); actor uuid:=auth.uid(); v public.gi_editions%rowtype;
 s public.standards%rowtype; local_id uuid; ver uuid; a public.gi_nodes%rowtype; dest uuid;
 ids jsonb:='{}'; role_id uuid; base text;
begin
 if not exists(select 1 from public.organization_members where organization_id=org and user_id=actor and status='active' and coalesce(profile_key,role_key)='admin') then raise insufficient_privilege;end if;
 select * into strict s from public.standards where id=p_model and scope='global' and status='active' and deleted_at is null for update;
 select * into strict v from public.gi_editions where model=s.id and revision=p_revision and state='published';
 select standard_id into local_id from public.gi_adoptions where organization_id=org and edition=v.id;
 if found then return local_id;end if;
 insert into public.standards(organization_id,scope,code,name,description,version,created_by)
 values(org,'tenant',s.code||' · GI v'||v.revision,v.title,v.summary,v.revision,actor) returning id into local_id;
 update public.standard_phases set status='archived',archived_at=now() where standard_id=local_id;
 for a in select * from public.gi_nodes where edition=v.id and enabled order by case kind when 'phase' then 1 when 'requirement' then 3 when 'subrequirement' then 4 else 2 end,position,id loop
 if a.kind='phase' then
 insert into public.standard_phases(standard_id,standard_scope,organization_id,name,sort_order,created_by)
 values(local_id,'tenant',org,a.title,a.position,actor) returning id into dest;
 elsif a.kind in ('clause','criterion') then
 insert into public.standard_clauses(standard_id,standard_scope,organization_id,phase_id,title,sort_order,created_by)
 values(local_id,'tenant',org,(ids->>a.parent::text)::uuid,a.title,a.position,actor) returning id into dest;
 else
 if a.kind='requirement' then
 insert into public.standard_requirements(standard_id,standard_scope,organization_id,clause_id,title,description,sort_order,created_by)
 values(local_id,'tenant',org,(ids->>a.parent::text)::uuid,a.title,a.summary,a.position,actor) returning id into dest;
 ids:=ids||jsonb_build_object('req'||a.id,dest);
 else dest:=(ids->>('req'||a.parent))::uuid;end if;
 insert into public.standard_roles(organization_id,code,name,created_by)
 values(org,'GI-'||md5(a.responsible),a.responsible,actor) on conflict(organization_id,code) do nothing;
 select id into strict role_id from public.standard_roles where organization_id=org and code='GI-'||md5(a.responsible) and name=a.responsible and status='active';
 base:=case a.response when 'indicator' then 'number' when 'document_approval' then 'upload' when 'text_evidence' then 'text' when 'justification' then 'text' else a.response end;
 insert into public.standard_items(standard_id,standard_scope,organization_id,requirement_id,title,description,sort_order,response_type,response_kind,
 is_required,instructions,interpretation_internal,acceptance_criteria,evidence_required,expected_document,default_deadline_days,review_periodicity,
 default_responsible_role_id,approval_required,validation_required,allows_external_link,checklist_schema,created_by,
 gi_response,gi_source,gi_node,gi_dependency)
 values(local_id,'tenant',org,dest,a.title,a.summary,case when a.kind='requirement' then 1 else a.position+1 end,
 case base when 'selection' then 'select' when 'text' then 'text_long' when 'external_link' then 'text_long' else base end,base,
 a.mandatory,a.interpretation,a.interpretation,a.acceptance,a.response in ('text_evidence','document_approval','upload'),a.evidence,a.deadline,a.frequency,
 role_id,a.response='document_approval',a.response='document_approval',base='external_link',
 case when base in ('selection','checklist') then to_jsonb(string_to_array(a.choices,chr(10))) else '[]'::jsonb end,actor,
 a.response,a.source,a.id,a.dependency) returning id into dest;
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
revoke all on function public.gi_adopt(uuid,integer) from public;
grant execute on function public.gi_adopt(uuid,integer) to authenticated;

-- Apply even to writes via older SECURITY DEFINER routines.
create function public.gi_lock_copy() returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare r jsonb;begin
 foreach r in array array[to_jsonb(old),to_jsonb(new)] loop
 if exists(select 1 from public.gi_adoptions where standard_id=(case when tg_table_name='standards' then r->>'id' else r->>'standard_id' end)::uuid)
 or (tg_table_name='standard_item_dependencies' and exists(select 1 from public.standard_items i join public.gi_adoptions g on g.standard_id=i.standard_id where i.id=(r->>'item_id')::uuid)) then raise insufficient_privilege; end if;
 end loop;
 if tg_op='DELETE' then return old;end if;return new;
end $$;
do $$ declare t text;begin
 foreach t in array array['standards','standard_versions','standard_phases','standard_clauses','standard_requirements','standard_items','standard_template_tasks','standard_expected_documents','standard_item_dependencies'] loop
 execute format('create trigger gi_protect_adoption before insert or update or delete on public.%I for each row execute function public.gi_lock_copy()',t);
 end loop;
end $$;
create policy gi_my_copies on public.gi_adoptions for select to authenticated using(organization_id=public.active_org_id() and public.is_org_member(organization_id));

-- Read only the public part of the current revision. No editorial notes or obsolete drafts.
create function public.gi_published_tree(p_model uuid) returns jsonb language sql stable security definer
set search_path=pg_catalog,public,pg_temp as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'parent',a.parent,'kind',a.kind,'title',a.title,
 'summary',a.summary,'mandatory',a.mandatory,'evidence',a.evidence,'response',a.response) order by a.position),'[]')
 from public.gi_nodes a join public.gi_editions e on e.id=a.edition join public.standards s on s.id=e.model
 where s.id=p_model and s.scope='global' and s.status='active' and e.state='published' and a.enabled
 and public.is_org_member(public.active_org_id())
$$;
revoke all on function public.gi_published_tree(uuid) from public;
grant execute on function public.gi_published_tree(uuid) to authenticated;
