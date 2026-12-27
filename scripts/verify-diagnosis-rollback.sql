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
result:=sgq_guided(imp.id);
if result->>'total'<>'53' or result->>'answered'<>'0' then raise exception 'empty';end if;
result:=sgq_guided(imp.id,'{"state":"answer","position":16,"answer":"Não","revision":0}');
result:=sgq_guided(imp.id,'{"state":"answer","position":16,"answer":"Não","revision":0}');
if result->>'answered'<>'1' or result#>>'{questions,15,revision}'<>'1' then raise exception 'duplicate';end if;
begin perform sgq_guided(imp.id,'{"state":"validate"}');raise exception 'approval';exception when insufficient_privilege then null;end;
begin perform sgq_guided(imp.id,'{"state":"answer","position":16,"answer":"Sim","revision":0}');raise exception 'stale';exception when serialization_failure then null;end;
result:=sgq_guided(imp.id,'{"state":"answer","position":16,"answer":"Sim","revision":1}');
if result#>>'{questions,15,revision}'<>'2' then raise exception 'edit';end if;
end $$;rollback;
