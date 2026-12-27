do $qa$
declare editor record; sid uuid:=gen_random_uuid(); model uuid; edition uuid; standard_ref uuid; version_ref uuid;
declare fresh_sid uuid:=gen_random_uuid();
declare outsider record; outsider_sid uuid:=gen_random_uuid();
declare customer_ref uuid; service_ref uuid; contract_ref uuid; contract_item_ref uuid;
declare workflow_item uuid; current_value jsonb;
declare result jsonb; imp public.implementations%rowtype; copied_snapshot jsonb;
begin
  select user_id,organization_id into strict editor from public.gi_catalog_editors limit 1;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id)
    values(sid,editor.user_id,editor.organization_id);
  perform set_config('request.jwt.claim.sub',editor.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
  result:=public.gi_catalog('create',jsonb_build_object('code','QA120-'||gen_random_uuid(),'title','Ensaio provisionamento',
    'kind','standard','summary','Escopo de ensaio','source','Material interno de ensaio','edition_label','QA','objective','Verificar contratação'));
  model:=(result->>'id')::uuid;edition:=(result->>'edition')::uuid;
  perform public.gi_import_catalog(model,edition,1,repeat('c',64),
    '[{"fase":"Kickoff","clausula":"Escopo","requisito":"Validar limites","descricao":"Registrar os limites","pergunta":"Qual é o escopo?","evidencia":"Ata","responsavel":"Gestor do SMS","aprovador":"Gestor do SMS","prazo":"1","aceite":"Ata aprovada"}]');
  result:=public.gi_catalog('get',jsonb_build_object('model',model));
  perform public.gi_catalog('node',jsonb_build_object('model',model,'edition',edition,'lock',2,'kind','rite',
    'parent',(select x->>'id' from jsonb_array_elements(result->'nodes') x where x->>'kind'='requirement'),
    'position',1,'title','Reunião de abertura','summary','Validar escopo','interpretation','Revisar limites','deadline',2,
    'responsible','Gestor do SMS','approver','Gestor do SMS','response','text','evidence','Ata','acceptance','Ata registrada',
    'source','Fonte interna','frequency','none','mandatory',true,'enabled',true,'choices','','note',''));
  perform public.gi_catalog('publish',jsonb_build_object('model',model,'edition',edition,'lock',3,
    'reviewed',true,'edition_confirmed',true,'review_status','accepted','review_decision','Ensaio de revisão com rollback'));
  standard_ref:=public.gi_adopt(model,1);
  select id,snapshot into strict version_ref,copied_snapshot from public.standard_versions
    where standard_id=standard_ref and organization_id=editor.organization_id and status='active';
  insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by)
    values(editor.organization_id,'QA120 Cliente '||gen_random_uuid(),editor.user_id,editor.user_id) returning id into customer_ref;
  insert into public.contracts(organization_id,customer_id,contract_number,start_date,status,created_by,updated_by)
    values(editor.organization_id,customer_ref,'QA120-'||gen_random_uuid(),current_date,'active',editor.user_id,editor.user_id) returning id into contract_ref;
  insert into public.services(organization_id,code,name,billing_unit,reference_price,minimum_price,standard_id,created_by,updated_by)
    values(editor.organization_id,'QA120-'||gen_random_uuid(),'Serviço ISO de ensaio','unidade',100,100,standard_ref,editor.user_id,editor.user_id) returning id into service_ref;
  begin
    insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,final_unit_price,line_total,created_by,updated_by)
      values(editor.organization_id,contract_ref,service_ref,1,100,100,100,100,editor.user_id,editor.user_id);
    raise exception 'Ativação sem versão foi aceita';
  exception when check_violation then
    if sqlerrm not like '%versão publicada%' then raise;end if;
  end;
  insert into public.service_standard_links(organization_id,service_id,standard_id,standard_scope,standard_version_id,created_by)
    values(editor.organization_id,service_ref,standard_ref,'tenant',version_ref,editor.user_id);
  insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,final_unit_price,line_total,created_by,updated_by)
    values(editor.organization_id,contract_ref,service_ref,1,100,100,100,100,editor.user_id,editor.user_id) returning id into contract_item_ref;
  update public.contract_items set status='active' where id=contract_item_ref;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id)
    values(fresh_sid,editor.user_id,editor.organization_id);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',fresh_sid)::text,true);
  if public.active_org_id() is distinct from editor.organization_id then raise exception 'Contexto da nova sessão incorreto';end if;
  select * into strict imp from public.implementations where contract_item_id=contract_item_ref;
  if imp.customer_id<>customer_ref or imp.contract_id<>contract_ref or imp.organization_id<>editor.organization_id
    or imp.source_standard_version_id<>version_ref or imp.source_standard_snapshot is distinct from copied_snapshot or imp.progress<>0
    then raise exception 'Identidade ou snapshot incorreto';end if;
  if (select count(*) from public.implementation_phases where implementation_id=imp.id)<>1
    or (select count(*) from public.implementation_tasks where implementation_id=imp.id and responsible_user_id=editor.user_id and due_date is not null)<>2
    or (select count(*) from public.implementation_documents where implementation_id=imp.id)<>2
    or (select count(*) from public.calendar_events where implementation_id=imp.id and client_id=customer_ref and not client_visible)<>1
    or not exists(select from public.implementation_assignments where implementation_id=imp.id and role_id is not null)
    or not exists(select from public.iso_contract_workspaces where implementation_id=imp.id and jsonb_array_length(exit_criteria)=2)
    then raise exception 'Fases, responsáveis, prazos, rito ou pasta incompletos';end if;
  select i.id into strict workflow_item from public.implementation_items i where i.implementation_id=imp.id and i.title='Validar limites';
  update public.implementation_items set evidence_required=true where id=workflow_item;
  update public.implementation_items set is_required=false where implementation_id=imp.id and id<>workflow_item;
  perform public.iso_requirement_workflow(imp.id,workflow_item,'submit','{"answer":"Resposta inicial"}');
  begin
    perform public.iso_requirement_workflow(imp.id,workflow_item,'approve','{}');
    raise exception 'Aprovação sem evidência foi aceita';
  exception when check_violation then null;end;
  insert into public.implementation_evidence(implementation_id,organization_id,item_id,storage_path,file_name,file_size,version,uploaded_by)
    values(imp.id,imp.organization_id,workflow_item,imp.organization_id||'/qa121/initial.txt','initial.txt',3,1,editor.user_id);
  perform public.iso_requirement_workflow(imp.id,workflow_item,'return','{"comment":"Corrigir a amostra"}');
  current_value:=public.iso_requirement_workflow(imp.id,workflow_item,'read','{}');
  if current_value->>'status'<>'needs_correction' or (current_value->>'progress')::numeric<>0 then
    raise exception 'Devolução ou progresso incorreto';end if;
  perform public.iso_requirement_workflow(imp.id,workflow_item,'submit','{"answer":"Resposta corrigida"}');
  insert into public.implementation_evidence(implementation_id,organization_id,item_id,storage_path,file_name,file_size,version,uploaded_by)
    values(imp.id,imp.organization_id,workflow_item,imp.organization_id||'/qa121/corrected.txt','corrected.txt',3,2,editor.user_id);
  current_value:=public.iso_requirement_workflow(imp.id,workflow_item,'read','{}');
  if (current_value->>'progress')::numeric<>0 then raise exception 'Envio contou como aprovação';end if;
  perform public.iso_requirement_workflow(imp.id,workflow_item,'approve','{"comment":"Amostra verificada"}');
  current_value:=public.iso_requirement_workflow(imp.id,workflow_item,'read','{}');
  if (current_value->>'progress')::numeric<>100 or current_value->>'status'<>'approved'
    or current_value#>>'{response,answer}'<>'Resposta corrigida' or jsonb_array_length(current_value->'history')<>4
    then raise exception 'Aprovação não persistiu';end if;
  select m.user_id,m.organization_id into strict outsider
  from public.organization_members m join public.organizations o on o.id=m.organization_id
  where m.organization_id<>editor.organization_id and m.status='active' and o.status='active' limit 1;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id)
    values(outsider_sid,outsider.user_id,outsider.organization_id);
  perform set_config('request.jwt.claim.sub',outsider.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',outsider_sid)::text,true);
  execute 'set local role authenticated';
  if public.active_org_id() is distinct from outsider.organization_id then raise exception 'Sessão B inválida';end if;
  if exists(select from public.iso_contract_workspaces where implementation_id=imp.id) then
    raise exception 'Pasta da implantação acessível a outro tenant';
  end if;
  begin
    perform public.iso_requirement_workflow(imp.id,workflow_item,'read','{}');
    raise exception 'Acesso cruzado ao requisito';
  exception when insufficient_privilege then null;end;
  execute 'reset role';
end $qa$;
select 'Resposta, devolução, nova evidência, aprovação, progresso e isolamento verificados' as result;
