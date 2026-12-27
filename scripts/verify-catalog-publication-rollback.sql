do $test$
declare editor record; sid uuid:=gen_random_uuid(); model uuid; edition uuid; req uuid; copied uuid;
declare r jsonb; ctx jsonb; node jsonb; batch jsonb;
begin
  select user_id,organization_id into strict editor from gi_catalog_editors limit 1;
  insert into user_active_organization_sessions(session_id,user_id,organization_id)
    values(sid,editor.user_id,editor.organization_id);
  perform set_config('request.jwt.claim.sub',editor.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
  r:=gi_catalog('create',jsonb_build_object('code','QA-CATALOG-'||gen_random_uuid(),'kind','standard',
     'title','Ensaio administrativo','summary','Escopo de teste','source','Referência interna','edition_label','QA','objective','Exercitar o editor'));
  model:=(r->>'id')::uuid; edition:=(r->>'edition')::uuid;
  ctx:=jsonb_build_object('model',model,'edition',edition);
  batch:='[{"fase":"Planejamento","clausula":"4.1 Contexto","requisito":"Revisar escopo","descricao":"Validar os limites","pergunta":"Onde começa o processo?","evidencia":"Ata de revisão","documento":"Termo de abertura","responsavel":"Qualidade","aprovador":"Direção","prazo":"5","aceite":"Ata aprovada"}]';
  r:=gi_import_catalog(model,edition,1,repeat('a',64),batch);
  if (r->>'added')::int<>1 then raise exception 'Importação incompleta';end if;
  r:=gi_import_catalog(model,edition,1,repeat('a',64),batch);
  if not (r->>'existing')::boolean then raise exception 'Repetição indevida';end if;
  r:=gi_catalog('get',ctx);
  select value into strict node from jsonb_array_elements(r->'nodes') where value->>'kind'='requirement';
  req:=(node->>'id')::uuid;
  perform gi_catalog('node',node||ctx||'{"lock":2,"title":"Revisar limites"}');
  perform gi_catalog('asset',ctx||jsonb_build_object('lock',3,'parent',req,'kind','question','title','Qual a extensão?'));
  r:=gi_catalog('copy',ctx||jsonb_build_object('lock',4,'code','QA-COPY-'||gen_random_uuid(),'title','Cópia administrativa'));
  copied:=(r->>'id')::uuid;
  r:=gi_catalog('get',jsonb_build_object('model',copied));
  if jsonb_array_length(r->'assets')<>4 or jsonb_array_length(r->'nodes')<>3 then raise exception 'Cópia incompleta';end if;
  perform gi_catalog('node',node||ctx||'{"lock":4,"title":"Revisar limites","enabled":false}');
  r:=gi_catalog('get',ctx);
  if not exists(select from jsonb_array_elements(r->'nodes') n where n->>'id'=req::text and n->>'enabled'='false'
    and n->>'title'='Revisar limites') then raise exception 'Edição ou inativação perdida';end if;
  r:=gi_catalog('get',jsonb_build_object('model',copied));
  begin
    perform gi_catalog('publish',jsonb_build_object('model',copied,'edition',r#>>'{versions,0,id}','lock',1,'reviewed',true));
    raise exception 'Publicação sem revisão aceita';
  exception when check_violation then null;
  end;
  perform gi_catalog('publish',jsonb_build_object('model',copied,'edition',r#>>'{versions,0,id}','lock',1,
    'reviewed',true,'edition_confirmed',true,'review_status','accepted','review_decision','Decisão documentada de homologação'));
  r:=gi_catalog('get',jsonb_build_object('model',copied));
  if r#>>'{versions,0,state}'<>'published' then raise exception 'Publicação perdida';end if;
end $test$;
select 'Cadastro, importação idempotente, edição, cópia, inativação, publicação e releitura aprovados' as result;
