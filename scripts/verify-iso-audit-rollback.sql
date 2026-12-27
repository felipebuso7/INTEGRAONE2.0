do $qa$
declare editor record; sid uuid:=gen_random_uuid(); model uuid; edition uuid; standard_ref uuid; version_ref uuid;
declare fresh_sid uuid:=gen_random_uuid();
declare outsider record; outsider_sid uuid:=gen_random_uuid();
declare audit_id uuid; requirement_ref uuid; nc_ref uuid; pac_ref uuid; verifier uuid; verify_sid uuid:=gen_random_uuid();
declare customer_ref uuid; service_ref uuid; contract_ref uuid; contract_item_ref uuid;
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
  select id into strict requirement_ref from public.implementation_items i where i.implementation_id=imp.id and i.title='Validar limites';
  result:=public.iso_audit_operation(imp.id,'create','{"title":"Plano ISO de ensaio","auditType":"external","certificationBody":"Organismo de ensaio","objective":"Verificar controles","scope":"Unidade de teste","criteria":"Referencial interno","methodology":"Entrevista e amostragem","team":"Equipe de teste","leader":"Auditor líder","processes":"Qualidade","resources":"Sala de reuniões","ppe":"Não aplicável","escort":"Supervisor","auditeeSigner":"Gestor do processo","schedule":[{"date":"2026-12-28","time":"09:00","activity":"Conferir o escopo","auditee":"Gestor","place":"Sala de teste"}]}');
  audit_id:=(result->>'id')::uuid;
  perform public.iso_audit_operation(imp.id,'finding',jsonb_build_object('audit',audit_id,'item',requirement_ref,
      'result','minor','fact','Amostra incompleta','proof','Registro sem assinatura','sample','Uma ata','interviewee','Gestor','owner',editor.user_id,'due',current_date+5));
  select id into strict nc_ref from public.implementation_nonconformities where implementation_id=imp.id;
  perform public.iso_audit_operation(imp.id,'pac',jsonb_build_object('audit',audit_id,'nc',nc_ref,
      'correction','Conferir as atas','cause','Validação omitida','action','Adicionar etapa de revisão'));
  select id into strict pac_ref from public.implementation_action_plans where nonconformity_id=nc_ref;
  perform public.iso_audit_operation(imp.id,'implement',jsonb_build_object('audit',audit_id,'nc',nc_ref,'pac',pac_ref,'proof','Revisão implantada'));
  begin
    perform public.iso_audit_operation(imp.id,'verify',jsonb_build_object('audit',audit_id,'nc',nc_ref,'pac',pac_ref,'result','effective','proof','Evidência analisada'));
    raise exception 'Autor verificou a própria implementação';
  exception when insufficient_privilege then null;end;
  select user_id into verifier from public.organization_members where organization_id=editor.organization_id and status='active'
    and coalesce(profile_key,role_key) in ('admin','manager') and user_id<>editor.user_id limit 1;
  if verifier is null then
    select id into strict verifier from auth.users where id<>editor.user_id
      and not exists(select from organization_members m where m.organization_id=editor.organization_id and m.user_id=auth.users.id) limit 1;
    insert into public.organization_members(organization_id,user_id,role_key,profile_key,status)
      values(editor.organization_id,verifier,'admin','admin','active');
  end if;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id) values(verify_sid,verifier,editor.organization_id);
  perform set_config('request.jwt.claim.sub',verifier::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',verify_sid)::text,true);
  perform public.iso_audit_operation(imp.id,'verify',jsonb_build_object('audit',audit_id,'nc',nc_ref,'pac',pac_ref,'result','ineffective','proof','Faltou outra ata'));
  if not exists(select from public.implementation_nonconformities where id=nc_ref and status='open') then raise exception 'NC não reaberta';end if;
  perform set_config('request.jwt.claim.sub',editor.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',fresh_sid)::text,true);
  perform public.iso_audit_operation(imp.id,'pac',jsonb_build_object('audit',audit_id,'nc',nc_ref,
      'correction','Revisar todas as atas','cause','Amostra inicial insuficiente','action','Verificar assinaturas em todo o período'));
  select id into strict pac_ref from public.implementation_action_plans where nonconformity_id=nc_ref and status='planned';
  perform public.iso_audit_operation(imp.id,'implement',jsonb_build_object('audit',audit_id,'nc',nc_ref,'pac',pac_ref,'proof','Registros revisados'));
  perform set_config('request.jwt.claim.sub',verifier::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',verify_sid)::text,true);
  perform public.iso_audit_operation(imp.id,'verify',jsonb_build_object('audit',audit_id,'nc',nc_ref,'pac',pac_ref,'result','effective','proof','Amostra independente confirmada'));
  result:=public.iso_audit_operation(imp.id,'read',jsonb_build_object('audit',audit_id));
  if result#>>'{nc,0,status}' is distinct from 'resolved' or jsonb_array_length(result->'entries')<>3
    or jsonb_array_length(result#>'{plan,schedule}')<>1 then raise exception 'Plano ou ciclo NC não persistiu';end if;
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
    perform public.iso_audit_operation(imp.id,'read',jsonb_build_object('audit',audit_id));
    raise exception 'Auditoria acessível em outro tenant';
  exception when insufficient_privilege or no_data_found then null;end;
  execute 'reset role';
end $qa$;
select 'Plano externo, NC, PAC, eficácia independente, reabertura e encerramento verificados' as result;
