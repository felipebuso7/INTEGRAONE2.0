-- Client reads use the same requirement and assessment basis as governance.
create function public.read_iso_client_overview(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp
as $$
declare i public.implementations%rowtype;
declare data jsonb;
begin
 select imp.* into i from public.implementations imp
 join public.customer_portal_members m on m.id=public.portal_member_for_org(imp.organization_id)
   and m.organization_id=imp.organization_id and m.customer_id=imp.customer_id
 where imp.id=p_id and imp.archived_at is null and imp.status<>'cancelled';
 if not found then raise insufficient_privilege;end if;
 select jsonb_build_object('name',i.name,'edition',i.source_standard_version,
 'consultant',(select display_name from user_profiles where user_id=i.responsible_user_id),
 'items',(select jsonb_agg(jsonb_build_object('id',a.id,'clause',coalesce(c.code||' ','')||c.title,'required',a.is_required))
 from implementation_items a join implementation_requirements r on r.id=a.requirement_id and r.implementation_id=p_id
 join implementation_clauses c on c.id=r.clause_id and c.implementation_id=p_id where a.implementation_id=p_id and a.organization_id=i.organization_id and a.status<>'archived' and a.execution_status<>'archived'),
 'tasks',(select jsonb_agg(jsonb_build_object('id',id,'status',status,'due',due_date)) from implementation_tasks where implementation_id=p_id and organization_id=i.organization_id and is_required and status not in ('cancelled','archived')),
 'documents',(select jsonb_agg(jsonb_build_object('id',id,'item',item_id,'status',status,'version',version,'expires',next_review_date)) from implementation_documents where implementation_id=p_id and organization_id=i.organization_id and status not in ('cancelled','archived')),
 'files',(select jsonb_agg(jsonb_build_object('id',id,'item',item_id,'status',status,'version',version,'collected',uploaded_at)) from implementation_evidence where implementation_id=p_id and organization_id=i.organization_id and status<>'archived'),
 'nc',(select jsonb_agg(jsonb_build_object('id',id,'title',title,'item',item_id,'status',status,'due',due_date,'severity',severity)) from implementation_nonconformities where implementation_id=p_id and organization_id=i.organization_id and status<>'cancelled'),
 'rites',(select jsonb_agg(jsonb_build_object('id',coalesce(o.id,e.id),'starts',coalesce(o.occurrence_starts_at,e.starts_at),'due',coalesce(o.occurrence_ends_at,e.ends_at),'status',coalesce(o.status,e.status),'result',coalesce(o.result,e.result),'finished',case when o.id is null then e.completed_at when o.status='completed' then o.updated_at end))
 from calendar_events e left join calendar_event_occurrences o on o.event_id=e.id and o.organization_id=e.organization_id
 where e.implementation_id=p_id and e.organization_id=i.organization_id and e.event_type='ritual' and e.client_visible and e.archived_at is null and e.status<>'cancelled' and coalesce(o.status,e.status)<>'cancelled'),
 'history',(select jsonb_agg(jsonb_build_object('id',r.id,'at',r.recorded,'kind',r.kind,'item',r.item,'data',jsonb_strip_nulls(jsonb_build_object('result',r.payload->'result','category',r.payload->'category','file',r.payload->'file','document',r.payload->'document','expires',r.payload->'expires','warningDays',r.payload->'warningDays'))) order by r.id)
 from sgq_records r where r.implementation=p_id and r.kind in ('assessment','approval','link','finding','rules'))) into data;
 return data;
end $$;
revoke all on function public.read_iso_client_overview(uuid) from public,anon;
grant execute on function public.read_iso_client_overview(uuid) to authenticated;

create function public.read_iso_portfolio_work(implementation_ids uuid[])
returns table(implementation uuid,stage smallint,state text)
language sql stable security definer set search_path=pg_catalog,public,pg_temp
as $$
 select w.implementation,w.stage,w.state
 from public.sgq_work w join public.implementations i on i.id=w.implementation
 where auth.uid() is not null and i.organization_id=public.active_org_id()
 and public.is_org_member(i.organization_id)
 and public.has_org_role(i.organization_id,array['consultant','project_manager'])
 and w.implementation=any(implementation_ids) and i.archived_at is null
 and (i.responsible_user_id=auth.uid() or exists (
   select 1 from public.implementation_assignments a where a.implementation_id=i.id and a.organization_id=i.organization_id
     and a.user_id=auth.uid() and a.status='active' and (a.starts_at is null or a.starts_at<=now()) and (a.ends_at is null or a.ends_at>=now())
 ) or public.has_profile_scope(i.organization_id,i.customer_id,i.project_id,null))
$$;
revoke all on function public.read_iso_portfolio_work(uuid[]) from public,anon;
grant execute on function public.read_iso_portfolio_work(uuid[]) to authenticated;
