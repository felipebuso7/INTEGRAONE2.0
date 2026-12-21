begin;
do $$
declare imp implementations%rowtype; actor uuid; sid uuid:=gen_random_uuid();result jsonb;
begin
select i.* into strict imp from implementations i join organizations o on o.id=i.organization_id where o.name like '%E2E%' and i.status<>'cancelled' and i.archived_at is null and exists(select from implementation_items where implementation_id=i.id and status<>'archived' and execution_status<>'archived') limit 1;
select m.user_id into strict actor from organization_members m where organization_id=imp.organization_id and status='active' and coalesce(profile_key,role_key) in ('admin','operational') limit 1;
insert into user_active_organization_sessions(session_id,user_id,organization_id) values(sid,actor,imp.organization_id);
perform set_config('request.jwt.claim.sub',actor::text,true);
perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
result:=sgq_center(imp.id);
if result->>'items' is null then raise exception 'empty';end if;
result:=sgq_center(imp.id,jsonb_build_object('kind','assessment','request',sid,'item',result#>>'{items,0,id}','process','Teste','unit','Teste','proof','Avaliação de teste','result','partial','comment','Rollback'));
if jsonb_array_length(result->'history')<>1 then raise exception 'assessment';end if;
begin perform sgq_center(imp.id,jsonb_build_object('kind','assessment','request',gen_random_uuid(),'item',gen_random_uuid()));raise exception 'foreign';exception when insufficient_privilege then null;end;
begin perform sgq_center(imp.id,jsonb_build_object('kind','opinion','request',gen_random_uuid()));raise exception 'role';exception when insufficient_privilege then null;end;
result:=sgq_center(imp.id,jsonb_build_object('kind','review','item',result#>>'{items,0,id}','request',gen_random_uuid(),'comment','Revisão de teste','context','Contexto','objectives','Objetivos','satisfaction','Satisfação','suppliers','Fornecedores','risks','Riscos','resources','Recursos','decision','Registrar ação de teste','owner',actor,'due',current_date+5));
if not exists(select from implementation_tasks where id=(result#>>'{history,1,data,task}')::uuid and implementation_id=imp.id) then raise exception 'missing task';end if;
result:=sgq_center(imp.id,jsonb_build_object('kind','finding','request',gen_random_uuid(),'item',result#>>'{items,0,id}','process','Compras','unit','Sede','proof','Verificação documental','criteria','Critérios internos','category','nc','severity','minor','owner',actor,'due',current_date+7,'comment','Registro de teste'));
if not exists(select from implementation_nonconformities where id=(result#>>'{history,2,data,nc}')::uuid and implementation_id=imp.id) then raise exception 'missing nc';end if;
end $$;rollback;