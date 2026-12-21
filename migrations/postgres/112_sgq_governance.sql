-- Append-only governance ledger; no grants on raw history.
create table public.sgq_records (
 id bigint generated always as identity primary key,
 implementation uuid not null references public.implementations(id),
 actor uuid not null references auth.users(id), recorded timestamptz not null default clock_timestamp(),
 kind text not null, item uuid references public.implementation_items(id),
 payload jsonb not null, request uuid not null, unique(implementation,request)
);
create index sgq_records_idx on public.sgq_records(implementation,kind,item,id desc);
alter table public.sgq_records enable row level security;
revoke all on public.sgq_records from public,anon,authenticated;

create function public.sgq_center(p_id uuid,p jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare
 i implementations%rowtype; uid uuid:=auth.uid(); role_name text; k text:=p->>'kind'; field text;
 target uuid:=(p->>'item')::uuid; doc uuid:=(p->>'document')::uuid; file_id uuid:=(p->>'file')::uuid;
 nc uuid:=(p->>'nc')::uuid; owner uuid:=(p->>'owner')::uuid; data jsonb; prior sgq_records%rowtype;
begin
 if uid is null then raise insufficient_privilege;end if;
 if p is not null then perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));end if;
 select * into i from implementations where id=p_id and organization_id=active_org_id()
 and archived_at is null and status<>'cancelled' and integral_client_scope(organization_id,customer_id,null);
 if not found then raise insufficient_privilege;end if;
 select coalesce(profile_key,role_key) into role_name from organization_members where organization_id=i.organization_id and user_id=uid and status='active';
 if role_name is null or not coalesce((role_name in ('admin','manager','operational') or
 (role_name in ('consultant','project_manager') and (i.responsible_user_id=uid or exists(
 select from implementation_assignments a where a.organization_id=i.organization_id and a.implementation_id=p_id and a.user_id=uid
 and status='active' and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now()))))),false) then raise insufficient_privilege;end if;
 if p is not null and not exists(select from sgq_records where implementation=p_id and request=(p->>'request')::uuid) then
 if k is null or k not in ('assessment','finding','audit','close','review','opinion','approval','rules','resolution','link')
 or jsonb_typeof(p)<>'object' or length(p::text)>30000 then raise check_violation;end if;
 if k in ('approval','opinion','resolution','close') and role_name<>'consultant' then raise insufficient_privilege;end if;
 if k='rules' and role_name<>'admin' then raise insufficient_privilege;end if;
 if target is not null or k in ('assessment','finding','approval','link','review') then
 if not exists(select from implementation_items where id=target and implementation_id=p_id and organization_id=i.organization_id and status<>'archived' and execution_status<>'archived') then raise insufficient_privilege;end if;
 end if;
 if doc is not null and not exists(select from implementation_documents where id=doc and implementation_id=p_id and organization_id=i.organization_id and status not in ('archived','cancelled')) then raise insufficient_privilege;end if;
 if file_id is not null and not exists(select from implementation_evidence where id=file_id and implementation_id=p_id and organization_id=i.organization_id and status<>'archived') then raise insufficient_privilege;end if;
 if owner is not null and not exists(select from organization_members where user_id=owner and organization_id=i.organization_id and status='active') then raise insufficient_privilege;end if;
 foreach field in array array['comment']||case k
 when 'assessment' then array['process','unit','result','proof']
 when 'finding' then array['process','unit','category','proof','criteria']
 when 'audit' then array['program','scope','criteria','auditors','competence','independence','date','sampling','questions']
 when 'close' then array['audit','meeting','report','effectiveness']
 when 'review' then array['context','objectives','satisfaction','suppliers','risks','resources','decision','owner','due']
 when 'opinion' then array['result','blockers']
 when 'resolution' then array['nc','containment','cause','extent','plan','proof','method','effectiveness']
 when 'link' then array['process','unit','period','date','proof']
 when 'rules' then array['warningDays']
 else array[]::text[] end loop
 if nullif(trim(p->>field),'') is null then raise check_violation;end if;
 end loop;
 if k='link' and doc is null and file_id is null then raise check_violation;end if;
 if k='link' and nullif(p->>'expires','')::date < (p->>'date')::date then raise check_violation;end if;
 if k='rules' and (p->>'warningDays')::int not between 0 and 365 then raise check_violation;end if;
 if k='assessment' and p->>'result' not in ('unknown','yes','partial','no','pending_na') then raise check_violation;end if;
 if k='approval' then
 select * into prior from sgq_records where implementation=p_id and item=target and kind in ('assessment','approval') order by id desc limit 1;
 if not found or prior.actor=uid or prior.payload->>'result' is distinct from 'pending_na' then raise insufficient_privilege;end if;
 p:=p||jsonb_build_object('result','na','original',prior.id);
 end if;
 if k='finding' then
 if p->>'category' not in ('nc','conformity','observation','opportunity','insufficient') then raise check_violation;end if;
 if p->>'category'='nc' then
 if owner is null or p->>'due' is null or coalesce(p->>'severity','') not in ('minor','major','critical') then raise check_violation;end if;
 insert into implementation_nonconformities(implementation_id,organization_id,item_id,title,description,severity,responsible_user_id,due_date,created_by,updated_by)
 values(p_id,i.organization_id,target,left(p->>'comment',120),p->>'proof',p->>'severity',owner,(p->>'due')::date,uid,uid) returning id into nc;
 p:=p||jsonb_build_object('nc',nc);
 end if;end if;
 if k='resolution' then
 update implementation_nonconformities set status='resolved',resolved_at=now(),resolved_by=uid,approval_status='approved',
 containment=p->>'containment',root_cause=p->>'cause',corrective_action=p->>'plan',updated_by=uid
 where id=nc and implementation_id=p_id and organization_id=i.organization_id and status not in ('cancelled','resolved') and responsible_user_id is distinct from uid;
 if not found then raise insufficient_privilege;end if;
 end if;
 if k='review' then
 insert into implementation_tasks(implementation_id,organization_id,customer_id,item_id,title,description,responsible_user_id,due_date,created_by)
 values(p_id,i.organization_id,i.customer_id,target,left(p->>'decision',140),p->>'comment',owner,(p->>'due')::date,uid) returning id into nc;
 p:=p||jsonb_build_object('task',nc);
 end if;
 if k='audit' then
 if not exists(select from implementation_items where implementation_id=p_id and status<>'archived') then raise check_violation;end if;
 p:=p||jsonb_build_object('checklist',(select jsonb_agg(jsonb_build_object('id',id,'title',title)) from implementation_items where implementation_id=p_id and status<>'archived' and execution_status<>'archived'));
 end if;
 if k='close' and (not exists(select from sgq_records where implementation=p_id and kind='audit' and id=(p->>'audit')::bigint)
 or exists(select from sgq_records where implementation=p_id and kind='close' and payload->>'audit'=p->>'audit')
 or exists(select from implementation_nonconformities where implementation_id=p_id and status not in ('cancelled','resolved'))) then raise check_violation;end if;
 if k='opinion' and (p->>'result' not in ('wait','conditional','recommend') or (p->>'result'='recommend' and
 (i.pre_audit_ready is not true or not exists(select from sgq_records where implementation=p_id and kind='close')
 or not exists(select from sgq_records where implementation=p_id and kind='review')
 or exists(select from implementation_nonconformities where implementation_id=p_id and status not in ('cancelled','resolved'))))) then raise check_violation;end if;
 if k in ('close','review','opinion') then
 p:=p||jsonb_build_object('snapshot',sgq_center(p_id,null)-'people'-'history',
 'trace',(select jsonb_agg(to_jsonb(r)-'implementation'-'request'-'payload'||jsonb_build_object('payload',r.payload-'snapshot'-'trace')) from sgq_records r where implementation=p_id),
 'answers',(select jsonb_agg(to_jsonb(r)) from implementation_item_responses r where implementation_id=p_id and organization_id=i.organization_id));
 end if;
 insert into sgq_records(implementation,actor,kind,item,payload,request) values(p_id,uid,k,target,p-'request',(p->>'request')::uuid);
 end if;

 select jsonb_build_object('role',role_name,'name',i.name,'edition',i.source_standard_version,
 'people',(select jsonb_agg(jsonb_build_object('id',m.user_id,'title',u.display_name)) from organization_members m join user_profiles u using(user_id) where m.organization_id=i.organization_id and m.status='active'),
 'items',(select jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'clause',coalesce(c.code||' ','')||c.title,'required',a.is_required))
 from implementation_items a join implementation_requirements r on r.id=a.requirement_id and r.implementation_id=p_id
 join implementation_clauses c on c.id=r.clause_id and c.implementation_id=p_id where a.implementation_id=p_id and a.organization_id=i.organization_id and a.status<>'archived' and a.execution_status<>'archived'),
 'tasks',(select jsonb_agg(jsonb_build_object('id',id,'title',title,'status',status,'due',due_date)) from implementation_tasks where implementation_id=p_id and organization_id=i.organization_id and is_required and status not in ('cancelled','archived')),
 'documents',(select jsonb_agg(jsonb_build_object('id',id,'title',title,'item',item_id,'status',status,'version',version,'expires',next_review_date)) from implementation_documents where implementation_id=p_id and organization_id=i.organization_id and status not in ('cancelled','archived')),
 'files',(select jsonb_agg(jsonb_build_object('id',id,'title',file_name,'item',item_id,'status',status,'version',version,'collected',uploaded_at)) from implementation_evidence where implementation_id=p_id and organization_id=i.organization_id and status<>'archived'),
 'nc',(select jsonb_agg(jsonb_build_object('id',id,'title',title,'item',item_id,'status',status,'due',due_date,'severity',severity)) from implementation_nonconformities where implementation_id=p_id and organization_id=i.organization_id and status<>'cancelled'),
 'rites',(select jsonb_agg(jsonb_build_object('id',coalesce(o.id,e.id),'title',e.title,'due',coalesce(o.occurrence_ends_at,e.ends_at),'status',coalesce(o.status,e.status),'result',coalesce(o.result,e.result),'finished',case when o.id is null then e.completed_at when o.status='completed' then o.updated_at end))
 from calendar_events e left join calendar_event_occurrences o on o.event_id=e.id and o.organization_id=e.organization_id
 where e.implementation_id=p_id and e.organization_id=i.organization_id and e.event_type='ritual' and e.archived_at is null and e.status<>'cancelled' and coalesce(o.status,e.status)<>'cancelled'),
 'history',(select jsonb_agg(jsonb_build_object('id',r.id,'actor',u.display_name,'at',r.recorded,'kind',r.kind,'item',r.item,'data',r.payload) order by r.id)
 from sgq_records r left join user_profiles u on u.user_id=r.actor where r.implementation=p_id)) into data;
 return data;
end $$;
revoke all on function public.sgq_center(uuid,jsonb) from public,anon;
grant execute on function public.sgq_center(uuid,jsonb) to authenticated;
