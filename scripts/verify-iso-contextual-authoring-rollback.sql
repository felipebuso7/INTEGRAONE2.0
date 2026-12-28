begin;
do $$
declare
  org uuid; actor uuid; model uuid; edition uuid; op_phase uuid; requirement uuid; rite uuid;
  created jsonb; applied uuid; customer uuid; imp uuid; event uuid; audit uuid; item uuid; task uuid;
  expected timestamptz; schedule jsonb;
  defaults jsonb:='{"summary":"","interpretation":"","evidence":"","responsible":"","approver":"","frequency":"none","response":"text","mandatory":true,"choices":"","note":"","acceptance":"","source":""}';
begin
  select o.id,o.created_by into strict org,actor from public.organizations o where o.name='PPQG Homologação A';
  insert into public.gi_catalog_editors(organization_id,user_id) values(org,actor) on conflict do nothing;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  perform set_config('request.headers','{}',true);
  insert into public.user_active_organizations(user_id,organization_id) values(actor,org)
    on conflict(user_id) do update set organization_id=excluded.organization_id;
  created:=public.gi_catalog('create',jsonb_build_object('title','Contexto QA','kind','standard',
    'code','QA-CONTEXT-'||gen_random_uuid(),'edition_label','QA','source','Fonte de teste','summary','Escopo QA','objective','Validar configuração'));
  model:=(created->>'id')::uuid; edition:=(created->>'edition')::uuid;
  created:=public.gi_catalog('node',defaults||jsonb_build_object('model',model,'edition',edition,'lock',1,'kind','phase','title','Preparação','position',1,'enabled',true));
  op_phase:=(created->>'node')::uuid;
  created:=public.gi_catalog('node',defaults||jsonb_build_object('model',model,'edition',edition,'lock',2,'kind','requirement',
    'parent',op_phase,'title','Preparar evidências','position',1,'enabled',true,'mandatory',true,
    'summary','Preparar materiais','interpretation','Revisar arquivos','source','Fonte QA','reference_code','QA-30',
    'response','text','frequency','none','deadline',10,'audit_lead_days',30,'evidence','Registro','responsible','Consultor',
    'acceptance','Registro aprovado'));
  requirement:=(created->>'node')::uuid;
  perform public.gi_catalog('asset',jsonb_build_object('model',model,'edition',edition,'lock',3,'kind','question',
    'parent',requirement,'title','Os registros foram revisados?'));
  created:=public.gi_catalog('node',defaults||jsonb_build_object('model',model,'edition',edition,'lock',4,'kind','rite',
    'parent',op_phase,'title','Revisão mensal','position',2,'enabled',true,'mandatory',false,
    'summary','Acompanhar mensalmente','interpretation','Revise os registros','source','Fonte QA',
    'response','text','frequency','monthly','deadline',12,'evidence','Ata','responsible','Consultor','approver','Gerente',
    'acceptance','Ata validada','rite_schedule',jsonb_build_object('anchor','completion','noticeDays',7,'output','minutes')));
  rite:=(created->>'node')::uuid;
  perform public.gi_catalog('publish',jsonb_build_object('model',model,'edition',edition,'lock',5,
    'reviewed',true,'edition_confirmed',true,'review_status','resolved','review_decision','Verificação local descartável'));
  applied:=public.gi_adopt(model,1);
  insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by) values(org,'QA contextual',actor,actor) returning id into customer;
  select id into strict imp from public.create_implementation_from_standard(customer,null,applied,'QA contextual',actor,current_date,null);

  select i.id into strict item from public.implementation_items i where i.implementation_id=imp and i.code='QA-30';
  select id into strict task from public.implementation_tasks where implementation_id=imp and item_id=item;
  insert into public.iso_audits(organization_id,implementation_id,title,created_by)
    values(org,imp,'Auditoria contextual QA',actor) returning id into audit;
  insert into public.iso_audit_entries(organization_id,audit_id,entry_kind,entry_key,revision,details,actor)
    values(org,audit,'plan',audit,1,'{"schedule":[{"date":"2030-04-30"}]}',actor);
  if not exists(select from public.implementation_tasks where id=task and due_date=date '2030-03-31' and preparation_audit_id=audit)
    then raise exception 'Prazo relativo incorreto';end if;

  select t.id into strict task from public.implementation_tasks t join public.implementation_items i on i.id=t.item_id
    join public.standard_items s on s.id=i.source_item_id where t.implementation_id=imp and s.gi_node=rite;
  select id into event from public.calendar_events where organization_id=org and implementation_task_id=task;
  if event is null then
    insert into public.calendar_events(organization_id,title,event_type,starts_at,ends_at,client_id,implementation_id,
      implementation_task_id,responsible_user_id,created_by,updated_by)
      values(org,'Revisão mensal','ritual','2030-01-10T12:00Z','2030-01-10T12:30Z',customer,imp,task,actor,actor,actor) returning id into event;
  end if;
  update public.calendar_events set status='completed',completed_at='2030-01-15T12:00Z',completed_by=actor where id=event;
  update public.calendar_events set completed_at='2030-01-16T12:00Z' where id=event;
  select starts_at,iso_rite_schedule into strict expected,schedule from public.calendar_events where iso_rite_previous_event=event;
  if expected<>'2030-02-15T12:00Z' or schedule->>'noticeDays'<>'7'
    then raise exception 'Recorrência ou snapshot incorretos: %, %',expected,schedule;end if;
end $$;
rollback;
