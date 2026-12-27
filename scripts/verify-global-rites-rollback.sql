begin;
do $$
declare
  editor record; other record;
  sid uuid:=gen_random_uuid(); sid_b uuid:=gen_random_uuid(); sid_reload uuid:=gen_random_uuid();
  model uuid; edition uuid; phase uuid; clause uuid; requirement uuid; rite uuid; copied uuid; copied_edition uuid; adopted uuid;
  result jsonb; ctx jsonb;
begin
  select user_id,organization_id into strict editor from gi_catalog_editors limit 1;
  select user_id,organization_id into strict other from organization_members
    where organization_id<>editor.organization_id and status='active' limit 1;
  insert into user_active_organization_sessions(session_id,user_id,organization_id) values
    (sid,editor.user_id,editor.organization_id),(sid_b,other.user_id,other.organization_id);
  perform set_config('request.jwt.claim.sub',editor.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
  result:=gi_catalog('create',jsonb_build_object('code','TEST-114-'||gen_random_uuid(),'kind','standard','title','Validação transacional 114'));
  model:=(result->>'id')::uuid; edition:=(result->>'edition')::uuid;
  ctx:=jsonb_build_object('model',model,'edition',edition,'summary','Resumo','interpretation','Orientação',
    'response','text_evidence','evidence','Ata','responsible','Qualidade','approver','Gestão',
    'acceptance','Ata revisada','source','Referência de teste','deadline',5,'frequency','none',
    'choices','','note','','enabled',true,'mandatory',true,'position',1);
  result:=gi_catalog('node',ctx||jsonb_build_object('lock',1,'kind','phase','title','Kickoff'));
  phase:=(result->>'node')::uuid;
  result:=gi_catalog('node',ctx||jsonb_build_object('lock',2,'kind','clause','parent',phase,'title','Cláusula 4'));
  clause:=(result->>'node')::uuid;
  result:=gi_catalog('node',ctx||jsonb_build_object('lock',3,'kind','requirement','parent',clause,'title','Revisar escopo'));
  requirement:=(result->>'node')::uuid;
  result:=gi_catalog('node',ctx||jsonb_build_object('lock',4,'kind','rite','parent',requirement,'title','Reunião de abertura'));
  rite:=(result->>'node')::uuid;
  perform gi_catalog('node',ctx||jsonb_build_object('lock',5,'id',rite,'kind','rite','parent',requirement,'title','Reunião revisada'));
  result:=gi_catalog('copy',ctx||jsonb_build_object('lock',6,'code','TEST-COPY-'||gen_random_uuid(),'title','Cópia de teste'));
  copied:=(result->>'id')::uuid; copied_edition:=(result->>'edition')::uuid;
  if copied=model or (select count(*) from gi_nodes where gi_nodes.edition=(result->>'edition')::uuid)<>4
    then raise exception 'Cópia incompleta'; end if;
  perform gi_catalog('save',jsonb_build_object('model',copied,'edition',copied_edition,'lock',1,
    'title','Cópia de teste','summary','Escopo de ensaio','source','Referência','kind','standard','notice',''));
  perform gi_catalog('publish',jsonb_build_object('model',copied,'edition',copied_edition,'lock',2));
  if to_regprocedure('public.guard_iso_edition_content()') is not null then
    begin
      update gi_nodes set title='Alteração indevida' where gi_nodes.edition=copied_edition;
      raise exception 'Conteúdo publicado alterado';
    exception when check_violation then null;
    end;
    begin
      update gi_editions set title='Alteração indevida' where id=copied_edition;
      raise exception 'Cabeçalho publicado alterado';
    exception when check_violation then null;
    end;
  end if;
  adopted:=gi_adopt(copied,1);
  if not exists(select from standard_items where standard_id=adopted and gi_node=rite
     and validator_role_id is not null and approval_required) then
    raise exception 'Rito ou aprovador omitido da adoção';
  end if;
  if gi_adopt(copied,1)<>adopted then raise exception 'Adoção duplicada';end if;
  perform gi_catalog('node',ctx||jsonb_build_object('lock',6,'id',requirement,'kind','requirement','parent',clause,'title','Revisar escopo','enabled',false));
  insert into user_active_organization_sessions(session_id,user_id,organization_id)
    values(sid_reload,editor.user_id,editor.organization_id);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid_reload)::text,true);
  result:=gi_catalog('get',jsonb_build_object('model',model));
  if not exists(select from jsonb_array_elements(result->'nodes') item where item->>'id'=rite::text and item->>'approver'='Gestão' and item->>'title'='Reunião revisada')
    or not exists(select from jsonb_array_elements(result->'nodes') item where item->>'id'=requirement::text and item->>'enabled'='false')
    then raise exception 'Alteração não persistida'; end if;
  if not exists(select from jsonb_array_elements(gi_catalog('list','{}')) m
    where m->>'id'=model::text and m->>'phases'='1' and m->>'requirements'='0') then
    raise exception 'Listagem não atualizou contagens';
  end if;
  perform set_config('request.jwt.claim.sub',other.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid_b)::text,true);
  begin
    perform gi_catalog('get',jsonb_build_object('model',model));
    raise exception 'Tenant não autorizado conseguiu consultar rascunho';
  exception when insufficient_privilege then null;
  end;
  begin
    perform gi_catalog('node',ctx||jsonb_build_object('lock',7,'id',requirement,'kind','requirement','parent',clause,'title','Alteração cruzada'));
    raise exception 'Tenant não autorizado conseguiu editar rascunho';
  exception when insufficient_privilege then null;
  end;
end $$;
select 'rite, approver, copy, adoption, new session and tenant denial verified' as result;
rollback;
