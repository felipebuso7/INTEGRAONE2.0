begin;
do $test$
declare org uuid; actor uuid; customer uuid; impl uuid; phase uuid; clause uuid; req uuid; req_two uuid;
  first_item uuid; second_item uuid; row_result public.implementations%rowtype;
begin
  select o.id,m.user_id into strict org,actor from public.organizations o
  join public.organization_members m on m.organization_id=o.id
  where o.name='PPQG Homologação A' and m.role_key='admin' and m.status='active' limit 1;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by)
  values(org,'QA D06 rollback',actor,actor) returning id into customer;
  insert into public.implementations(organization_id,customer_id,source_standard_id,source_standard_scope,
    source_standard_version,name,responsible_user_id,created_by,updated_by)
  values(org,customer,gen_random_uuid(),'tenant',1,'QA D06 rollback',actor,actor,actor) returning id into impl;
  insert into public.implementation_phases(implementation_id,organization_id,name,sort_order)
  values(impl,org,'Fase QA',1) returning id into phase;
  insert into public.implementation_clauses(implementation_id,organization_id,phase_id,title,sort_order)
  values(impl,org,phase,'Cláusula QA',1) returning id into clause;
  insert into public.implementation_requirements(implementation_id,organization_id,clause_id,title,sort_order)
  values(impl,org,clause,'Primeiro requisito',1) returning id into req;
  insert into public.implementation_requirements(implementation_id,organization_id,clause_id,title,sort_order)
  values(impl,org,clause,'Segundo requisito',2) returning id into req_two;
  insert into public.implementation_items(implementation_id,organization_id,requirement_id,title,sort_order,response_type,is_required,approval_required,default_weight,execution_status)
  values(impl,org,req,'Item 1',1,'text_long',true,true,2,'completed') returning id into first_item;
  insert into public.implementation_items(implementation_id,organization_id,requirement_id,title,sort_order,response_type,is_required,default_weight,execution_status)
  values(impl,org,req,'Item 2',2,'text_long',true,1,'approved'),
        (impl,org,req_two,'Item 3',1,'text_long',true,1,'approved');
  insert into public.implementation_tasks(implementation_id,organization_id,item_id,title,status,is_required,created_by,completed_at)
  values(impl,org,first_item,'Tarefa entregue','done',true,actor,now());
  select id into strict second_item from public.implementation_items where implementation_id=impl and requirement_id=req_two;
  row_result:=public.refresh_iso_required_progress(impl,org);
  if row_result.progress<>33.33 or (row_result.progress_metrics->>'total')::int<>2
    or (row_result.progress_metrics#>>array['clauses',clause::text,'progress'])::numeric<>33.33 then
    raise exception 'Progresso divergente entre níveis: %',row_result.progress_metrics;
  end if;
  update public.implementation_items set execution_status='approved' where id=first_item;
  row_result:=public.refresh_iso_required_progress(impl,org);
  if row_result.progress<>100 then raise exception 'Aprovação não atualizou o progresso'; end if;
  update public.implementation_items set execution_status='not_started',applicability_decision='Escopo não aplicável' where id=second_item;
  row_result:=public.refresh_iso_required_progress(impl,org);
  if row_result.progress<>66.67 then raise exception 'Justificativa sem aprovação saiu da base'; end if;
  insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
  values(impl,org,'item',second_item,'workflow_not_applicable','{"comment":"Escopo não aplicável"}',actor);
  row_result:=public.refresh_iso_required_progress(impl,org);
  if row_result.progress<>100 or (row_result.progress_metrics->>'total')::int<>1 then raise exception 'N/A aprovado permaneceu na base'; end if;
end $test$;
rollback;
