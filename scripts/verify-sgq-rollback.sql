-- Run only on E2E after migration 111. Rolls back the test session and work.
begin;
do $$
declare imp implementations%rowtype; actor uuid; sid uuid:=gen_random_uuid();result jsonb;
begin
select i.* into strict imp from implementations i join organizations o on o.id=i.organization_id where o.name like '%E2E%' and i.status<>'cancelled' and i.archived_at is null and not exists(select from public.sgq_work where implementation=i.id) limit 1;
select m.user_id into strict actor from organization_members m where organization_id=imp.organization_id and status='active' and coalesce(profile_key,role_key) in ('admin','operational') limit 1;
insert into user_active_organization_sessions(session_id,user_id,organization_id) values(sid,actor,imp.organization_id);
perform set_config('request.jwt.claim.sub',actor::text,true);
perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
perform public.sgq_seed(imp.id);
result:=sgq_journey(imp.id,'{"state":"doing","comment":"Teste transacional","revision":1,"stage":1,"seq":1}');
if jsonb_array_length(result->'work')<>(case when to_regclass('public.sgq_forms') is null then 21 else 22 end) or result#>>'{work,0,state}' is distinct from 'doing' then raise exception 'work';end if;
begin perform sgq_journey(imp.id,'{"state":"doing","comment":"Teste transacional","revision":1,"stage":2,"seq":1}');raise exception 'unlocked';exception when raise_exception then if sqlerrm<>'Etapa anterior pendente' then raise;end if;end;
begin perform sgq_journey(imp.id,'{"state":"done","comment":"Teste transacional","revision":2,"stage":1,"seq":1}');raise exception 'unauthorized';exception when insufficient_privilege then null;end;
end $$;rollback;