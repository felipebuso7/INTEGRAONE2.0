begin;
do $test$
#variable_conflict use_variable
declare a_org uuid; a_user uuid; b_org uuid; b_user uuid; a_sid uuid:=gen_random_uuid(); b_sid uuid:=gen_random_uuid();
 account_a uuid; account_b uuid; impl_a uuid; impl_b uuid; other_a uuid; item_a uuid; item_b uuid; item_other uuid; answer_key text; evidence uuid; ref jsonb; model uuid; edition uuid; revision_two uuid; phase uuid; external_phase uuid; clause uuid; subclause uuid; requirement uuid; adopted_a uuid; adopted_b uuid; v uuid; draft jsonb;
 code text:='QA-EDITOR-'||left(gen_random_uuid()::text,12);
begin
 select o.id,m.user_id into strict a_org,a_user from public.organizations o join public.organization_members m on m.organization_id=o.id
 where o.name='PPQG Homologação A' and m.profile_key='admin' and m.status='active' limit 1;
 select o.id,m.user_id into strict b_org,b_user from public.organizations o join public.organization_members m on m.organization_id=o.id
 where o.name='PPQG Homologação B' and m.profile_key='admin' and m.status='active' and m.user_id<>a_user limit 1;
 insert into public.user_active_organization_sessions(session_id,user_id,organization_id) values(a_sid,a_user,a_org),(b_sid,b_user,b_org);
 insert into public.gi_catalog_editors(organization_id,user_id) values(a_org,a_user) on conflict do nothing;
 perform set_config('request.jwt.claim.sub',a_user::text,true);
 perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',a_sid)::text,true);
 draft:=public.gi_catalog('create',jsonb_build_object('title','QA editorial técnico','code',code,'kind','standard',
   'summary','Escopo de teste','source','Registro de teste isolado','edition_label','QA','objective','Verificar o versionamento'));
 model:=(draft->>'id')::uuid;
 edition:=(draft->>'edition')::uuid;
 perform public.gi_catalog('journey_defaults',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition)));
 perform public.gi_catalog('journey_defaults',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition)));
 if (select count(*) from public.gi_nodes where gi_nodes.edition=edition and kind='phase')<>7 then raise exception 'Fases padrão duplicadas'; end if;
 select id into strict external_phase from public.gi_nodes n where n.edition=edition and n.title='Auditoria externa';
 perform public.gi_catalog('audit_stages',jsonb_build_object('model',model,'edition',edition,'parent',external_phase,'lock',(select lock_number from public.gi_editions where id=edition)));
 if (select count(*) from public.gi_nodes n where n.edition=edition and n.parent=external_phase and n.title in ('Stage 1','Stage 2'))<>2 then
   raise exception 'Etapas de auditoria externa ausentes';
 end if;
 update public.gi_nodes n set enabled=false where n.edition=edition and n.parent=external_phase;
 select id into strict phase from public.gi_nodes n where n.edition=edition and n.title='Implantação';
 update public.gi_nodes n set enabled=false where n.edition=edition and n.kind='phase' and id<>phase;
 insert into public.gi_nodes(edition,parent,kind,title,position) values(edition,phase,'clause','Cláusula QA',1) returning id into clause;
 insert into public.gi_nodes(edition,parent,kind,title,position) values(edition,clause,'clause','Subcláusula QA',1) returning id into subclause;
 draft:=public.gi_catalog('node',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition),
    'kind','requirement','parent',subclause,'title','Requisito QA','position',1,'enabled',true,'mandatory',true,
    'summary','Resumo QA','interpretation','Interpretação QA','source','Referência de teste','evidence','Evidência QA','responsible','Responsável QA',
    'approver','Aprovador QA','acceptance','Aceite QA','deadline',1,'response','text','frequency','none','note','','choices','','progress_weight',2.5));
 requirement:=(draft->>'node')::uuid;
 perform public.gi_catalog('asset',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition),
    'parent',requirement,'kind','question','title','Pergunta QA','instructions','Orientação QA'));
 perform public.gi_catalog('asset',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition),
    'parent',requirement,'kind','task','title','Tarefa explícita QA','instructions','Executar em QA'));
 perform public.gi_catalog('asset',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition),
    'parent',requirement,'kind','document','title','Documento explícito QA','instructions','Anexar em QA'));
 perform public.gi_catalog('asset',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition),
    'parent',requirement,'kind','form_field','title','Setor de teste','instructions','{"type":"select","required":true,"options":["A","B"]}'));
 perform public.gi_catalog('publish',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition),
    'reviewed',true,'edition_confirmed',true,'review_status','resolved','review_decision','Aprovação exclusiva do ensaio transacional QA'));
 begin
   update public.gi_nodes n set progress_weight=3 where n.edition=edition and n.id=requirement;
   raise exception 'Edição publicada ficou editável';
 exception when check_violation then null;
 end;
 adopted_a:=public.gi_adopt(model,1);
 select id into strict v from public.standard_versions where standard_id=adopted_a and organization_id=a_org and status='active';
 if (select snapshot#>>'{phases,0,clauses,1,requirements,0,items,0,default_weight}' from public.standard_versions where id=v)::numeric is distinct from 2.5 then
   raise exception 'Peso não chegou ao snapshot publicado';
 end if;
 insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by)
 values(a_org,'QA Execução A',a_user,a_user) returning id into account_a;
 select id into strict impl_a from public.create_implementation_from_standard(account_a,null,adopted_a,'QA A execução',a_user,current_date,null);
 select id,editorial_form#>>'{0,id}' into strict item_a,answer_key from public.implementation_items where implementation_id=impl_a;
 if answer_key is null then raise exception 'Formulário não instanciado'; end if;
 begin
   perform public.iso_requirement_workflow(impl_a,item_a,'submit','{"fields":{}}');
   raise exception 'Campo obrigatório ignorado';
 exception when check_violation then null;
 end;
 perform public.iso_requirement_workflow(impl_a,item_a,'submit',jsonb_build_object('fields',jsonb_build_object(answer_key,'B')));
 if public.iso_requirement_workflow(impl_a,item_a,'read')#>>array['response','fields',answer_key] is distinct from 'B' then
   raise exception 'Resposta não persistida';
 end if;
 select id into strict other_a from public.create_implementation_from_standard(account_a,null,adopted_a,'QA A outro contexto',a_user,current_date,null);
 select id into strict item_other from public.implementation_items where implementation_id=other_a;
 insert into public.implementation_evidence(implementation_id,organization_id,item_id,storage_path,file_name,file_size,version,uploaded_by,status)
 values(impl_a,a_org,item_a,a_org||'/qa/local.txt','local.txt',1,1,a_user,'approved') returning id into evidence;
 ref:=public.iso_evidence_reference(other_a,item_other,'link',evidence);
 if ref->>'status'<>'submitted' or coalesce(public.iso_has_approved_evidence_reference(a_org,other_a,item_other),false)
 then raise exception 'Evidência herdou aprovação'; end if;
 perform public.iso_evidence_reference(other_a,item_other,'approve',evidence,'Atende ao critério local');
 if not public.iso_has_approved_evidence_reference(a_org,other_a,item_other) then raise exception 'Vínculo aprovado ausente'; end if;
 perform set_config('request.jwt.claim.sub',b_user::text,true);
 perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',b_sid)::text,true);
 adopted_b:=public.gi_adopt(model,1);
 insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by)
 values(b_org,'QA Execução B',b_user,b_user) returning id into account_b;
 select id into strict impl_b from public.create_implementation_from_standard(account_b,null,adopted_b,'QA B execução',b_user,current_date,null);
 select id into strict item_b from public.implementation_items where implementation_id=impl_b;
 begin
   perform public.iso_evidence_reference(impl_b,item_b,'link',evidence);
   raise exception 'Referência cruzou tenant';
 exception when no_data_found then null;
 end;
 if not exists(select 1 from public.implementation_items where implementation_id=impl_a and organization_id=a_org)
   or not exists(select 1 from public.implementation_items where implementation_id=impl_b and organization_id=b_org) then
   raise exception 'Execuções sem requisitos persistidos';
 end if;
 if (select count(*) from public.implementation_questions where implementation_id in(impl_a,impl_b)
     and question='Pergunta QA' and guidance='Orientação QA')<>2 then raise exception 'Perguntas não foram propagadas'; end if;
 if (select count(*) from public.implementation_tasks where implementation_id in(impl_a,impl_b) and title='Tarefa explícita QA')<>2
    or (select count(*) from public.implementation_documents where implementation_id in(impl_a,impl_b) and title='Documento explícito QA')<>2
    then raise exception 'Materiais não foram propagados'; end if;
 if adopted_a=adopted_b then raise exception 'Adoções não isoladas'; end if;
 set local role authenticated;
 if exists(select 1 from public.implementations where id=impl_a) or not exists(select 1 from public.implementations where id=impl_b)
    or exists(select 1 from public.standard_versions where standard_id=adopted_a)
    or not exists(select 1 from public.standard_versions where standard_id=adopted_b) then raise exception 'Adoção com leitura cruzada'; end if;
 reset role;
 perform set_config('request.jwt.claim.sub',a_user::text,true);
 perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',a_sid)::text,true);
 draft:=public.gi_catalog('duplicate',jsonb_build_object('model',model,'edition',edition,'lock',(select lock_number from public.gi_editions where id=edition)));
 revision_two:=(draft->>'edition')::uuid;
 if not exists(select 1 from public.gi_nodes n where n.edition=revision_two and n.id=requirement and n.progress_weight=2.5) then
   raise exception 'Duplicação perdeu o peso';
 end if;

 if (select source_standard_id from public.implementations where id=impl_a) is distinct from adopted_a then raise exception 'Rascunho mudou execução existente'; end if;
 if not exists(select from jsonb_array_elements(public.iso_context_team_candidates(impl_a)) candidate where candidate->>'userId'=a_user::text)
   or exists(select from jsonb_array_elements(public.iso_context_team_candidates(impl_a)) candidate where candidate->>'userId'=b_user::text) then
   raise exception 'Lista de equipe fora do contexto';
 end if;
 ref:=to_jsonb(public.iso_assign_context(impl_a,'project',impl_a,'responsible',a_user));
 if ref is distinct from to_jsonb(public.iso_assign_context(impl_a,'project',impl_a,'responsible',a_user)) then raise exception 'Atribuição duplicada'; end if;
 begin
   perform public.iso_assign_context(impl_a,'project',impl_a,'responsible',b_user);
   raise exception 'Responsabilidade cruzou tenant';
 exception when check_violation then null;
 end;
 if jsonb_array_length(public.iso_context_team(impl_a))<>1 then raise exception 'Responsabilidade não registrada'; end if;
 update public.gi_nodes n set title='Redação editorial revisada' where n.edition=revision_two and n.id=requirement;
 perform public.gi_catalog('publish',jsonb_build_object('model',model,'edition',revision_two,'lock',(select lock_number from public.gi_editions where id=revision_two),
   'reviewed',true,'edition_confirmed',true,'review_status','resolved','review_decision','Segunda revisão descartável do ensaio QA'));
 if public.preview_iso_edition_update(impl_a,revision_two)#>>'{changes,0,applyState}' is distinct from 'execution_exists' then
   raise exception 'A prévia não identificou execução existente';
 end if;
 begin
   perform public.apply_iso_editorial_wording(impl_a,revision_two,array[requirement]);
   raise exception 'Redação aplicada sobre resposta existente';
 exception when check_violation then null;
 end;
 -- Third untouched instance proves selective application without rewriting the source snapshot.
 select id into strict other_a from public.create_implementation_from_standard(account_a,null,adopted_a,'QA A redação',a_user,current_date,null);
 select id into strict item_other from public.implementation_items where implementation_id=other_a;
 if public.preview_iso_edition_update(other_a,revision_two)#>>'{changes,0,applyState}' is distinct from 'eligible' then
   raise exception 'A prévia não identificou redação aplicável';
 end if;
 ref:=to_jsonb(public.apply_iso_editorial_wording(other_a,revision_two,array[requirement]));
 if public.preview_iso_edition_update(other_a,revision_two)#>>'{changes,0,applyState}' is distinct from 'applied' then
   raise exception 'A prévia não reconheceu atualização aplicada';
 end if;
 if ref<>'1'::jsonb
   or (select title from public.implementation_items where id=item_other)<>'Redação editorial revisada'
   or (select source_standard_id from public.implementations where id=other_a) is distinct from adopted_a then
   raise exception 'Redação assistida não persistiu';
 end if;
end $test$;
rollback;
