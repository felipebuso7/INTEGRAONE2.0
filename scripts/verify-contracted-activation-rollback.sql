begin;
do $test$
declare
  central uuid; actor uuid; member_a uuid; member_b uuid; sid uuid:=gen_random_uuid(); a_sid uuid:=gen_random_uuid(); b_sid uuid:=gen_random_uuid();
  invalid_customer uuid; a_customer uuid; b_customer uuid; a_env uuid; b_env uuid; a_contract uuid; b_contract uuid;
  a_item uuid; b_item uuid; service uuid; second_service uuid; second_item uuid;
  iso_service uuid; iso_model uuid; iso_version uuid; iso_item uuid; iso_impl uuid;
  a_exec uuid; b_exec uuid; bm uuid; portal_user uuid; candidate uuid; request uuid; membership uuid; result jsonb; source jsonb; trial text:=left(gen_random_uuid()::text,8);
  revision_date date:=date_trunc('month',current_date)::date+2;
begin
  select m.user_id,o.id into strict actor,central from public.organizations o join public.organization_members m on m.organization_id=o.id
  where o.name='PPQG Homologação A' and m.status='active' and m.role_key='admin' limit 1;
  select m.user_id into strict member_b from public.organizations o join public.organization_members m on m.organization_id=o.id
  where o.name='PPQG Homologação B' and m.status='active' and m.user_id<>actor limit 1;
  member_a:=actor;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id) values(sid,actor,central);
  perform set_config('request.jwt.claim.sub',actor::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
  perform public.ensure_default_execution_models();

  insert into public.customers(organization_id,legal_name,responsible_user_id,tax_id,converted_by)
  values(central,'QA D03 A '||trial,actor,'11222333000181',actor) returning id into a_customer;
  insert into public.customers(organization_id,legal_name,responsible_user_id,tax_id,converted_by)
  values(central,'QA D03 B '||trial,actor,'04252011000110',actor) returning id into b_customer;
  a_env:=(public.ensure_customer_environment(a_customer,actor)->>'environment_id')::uuid;
  b_env:=(public.ensure_customer_environment(b_customer,actor)->>'environment_id')::uuid;
  insert into public.organization_members(organization_id,user_id,role_key,profile_key,status)
    values(b_env,member_b,'operational','operational','active');
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id)
    values(a_sid,member_a,a_env),(b_sid,member_b,b_env);
  insert into public.services(organization_id,code,name,reference_price,minimum_price,billing_unit,execution_model_code,created_by,updated_by)
    values(central,'QA-T-'||trial,'QA Treinamento',125,100,'unidade','TREINAMENTO',actor,actor) returning id into service;
  insert into public.services(organization_id,code,name,reference_price,minimum_price,billing_unit,execution_model_code,created_by,updated_by)
    values(central,'QA-A-'||trial,'QA Alocação',200,100,'hora','ALOCACAO_PROFISSIONAL',actor,actor) returning id into second_service;

  insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by)
  values(central,'QA D12 '||trial,actor,actor) returning id into invalid_customer;
  if public.customer_environment_readiness(invalid_customer) is distinct from 'invalid_cnpj' then raise exception 'CNPJ ausente não sinalizado'; end if;
  begin
    perform public.create_contract_with_items(jsonb_build_object('customer_id',invalid_customer,'contract_number','QA-D12-'||trial,'start_date',revision_date-2,'status','active'),
      jsonb_build_array(jsonb_build_object('service_id',service,'quantity',1)));
    raise exception 'Cliente sem CNPJ ativado';
  exception when check_violation then null;
  end;
  if exists(select from public.contracts where customer_id=invalid_customer)
    or exists(select from public.customer_environments where customer_id=invalid_customer) then raise exception 'Cadastro irregular produziu vínculo'; end if;

  result:=public.create_contract_with_items(jsonb_build_object('customer_id',a_customer,'contract_number','QA-A-'||trial,'start_date',revision_date-2,'status','draft'),
    jsonb_build_array(jsonb_build_object('service_id',service,'quantity',2),jsonb_build_object('service_id',second_service,'quantity',1)));
  a_contract:=(result#>>'{contract,id}')::uuid;
  select id into strict a_item from public.contract_items where contract_id=a_contract and service_id=service;
  select id into strict second_item from public.contract_items where contract_id=a_contract and service_id=second_service;
  if exists(select 1 from public.contracted_service_activations where contract_id=a_contract) then raise exception 'Rascunho ativado'; end if;
  perform public.change_dedicated_contract_status(a_contract,'active','Aprovação teste');
  result:=public.activate_contracted_service(a_contract,a_item);
  if result->>'environment_id'<>a_env::text or (result->>'reused')::boolean is distinct from true then raise exception 'Ativação A não foi idempotente'; end if;
  a_exec:=(result->>'execution_id')::uuid;
  if (select count(*) from public.contracted_service_activations where contract_id=a_contract)<>2 then raise exception 'Ativação de múltiplos serviços falhou'; end if;
  if exists(select 1 from public.service_execution_instances where organization_id=central and contract_id=a_contract) then raise exception 'Execução criada na central'; end if;
  if not exists(select 1 from public.service_execution_instance_items where instance_id=a_exec and organization_id=a_env) then raise exception 'Treinamento sem tarefa local'; end if;

  result:=public.create_contract_with_items(jsonb_build_object('customer_id',b_customer,'contract_number','QA-B-'||trial,'start_date',revision_date-2,'status','active'),
    jsonb_build_array(jsonb_build_object('service_id',service,'quantity',1)));
  b_contract:=(result#>>'{contract,id}')::uuid;
  select id into strict b_item from public.contract_items where contract_id=b_contract;
  result:=public.activate_contracted_service(b_contract,b_item);
  b_exec:=(result->>'execution_id')::uuid;
  if result->>'environment_id'<>b_env::text or a_exec=b_exec then raise exception 'Execução de B fora do tenant'; end if;

  insert into public.standards(organization_id,scope,code,name,version,status,created_by)
  values(central,'tenant','QA-'||trial,'QA Modelo ISO',1,'active',actor) returning id into iso_model;
  insert into public.standard_versions(standard_id,organization_id,version,status,snapshot,created_by)
  values(iso_model,central,1,'active','{"phases":[{"name":"Diagnóstico","clauses":[{"title":"Contexto","requirements":[{"title":"Escopo","items":[{"title":"Limites","is_required":true,"tasks":[{"title":"Definir escopo"}],"documents":[{"title":"Escopo aprovado"}]}]}]}]}]}',actor)
  returning id into iso_version;
  insert into public.services(organization_id,code,name,reference_price,minimum_price,billing_unit,execution_model_code,standard_id,created_by,updated_by)
  values(central,'QA-ISO-'||trial,'QA Implantação ISO',100,100,'unidade','IMPLANTACAO_ISO',iso_model,actor,actor) returning id into iso_service;
  insert into public.service_standard_links(organization_id,service_id,standard_id,standard_scope,standard_version_id,status,created_by)
  values(central,iso_service,iso_model,'tenant',iso_version,'active',actor)
  on conflict (organization_id,service_id,standard_id) where status='active' do update set standard_version_id=excluded.standard_version_id;
  insert into public.contract_items(organization_id,contract_id,service_id,quantity,reference_unit_price,minimum_unit_price,final_unit_price,line_total,created_by,updated_by)
  values(central,a_contract,iso_service,1,100,100,100,100,actor,actor) returning id into iso_item;
  result:=public.activate_contracted_service(a_contract,iso_item);
  iso_impl:=(result->>'implementation_id')::uuid;
  if iso_impl is null or not exists(select 1 from public.implementation_tasks where implementation_id=iso_impl and organization_id=a_env)
    or not exists(select 1 from public.implementation_documents where implementation_id=iso_impl and organization_id=a_env)
    or not exists(select 1 from public.iso_contract_workspaces where implementation_id=iso_impl and storage_prefix like a_env::text||'/%') then
    raise exception 'Implantação, tarefas, documentos ou prefixo ISO ausentes';
  end if;

  perform public.manage_contracted_billing(a_contract,a_item,'terms',jsonb_build_object('date',revision_date-2,'mode','training','unitPrice',125,'quantityLimit',2));
  perform public.manage_contracted_billing(a_contract,second_item,'terms',jsonb_build_object('date',revision_date-2,'mode','allocation','unitPrice',200,'quantityLimit',1));
  source:=jsonb_build_object('date',revision_date,'quantity',1,'reference','QA turma');
  result:=public.manage_contracted_billing(a_contract,a_item,'source',source);
  if result->>'id'<>(public.manage_contracted_billing(a_contract,a_item,'source',source)->>'id') then raise exception 'Lançamento duplicado'; end if;
  perform public.manage_contracted_billing(a_contract,second_item,'source',jsonb_build_object('date',revision_date,'quantity',1,'reference','QA apontamento'));
  if public.contract_monthly_bulletin(b_contract,date_trunc('month',revision_date)::date,'prepare')->>'reason'<>'sem_valor_elegivel' then raise exception 'Competência sem valor gerou cobrança'; end if;
  result:=public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'prepare');
  bm:=(result#>>'{bulletin,id}')::uuid;
  if (result#>>'{bulletin,total}')::numeric is distinct from 325 or jsonb_array_length(result->'lines')<>2 then raise exception 'BM incorreto: %', result; end if;
  if bm::text<>(public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'prepare')#>>'{bulletin,id}') then raise exception 'BM duplicado'; end if;
  perform public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'approve');
  perform public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'invoice','QA documento');
  result:=public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'receive','QA comprovante');
  if result#>>'{bulletin,state}'<>'received' then raise exception 'Histórico financeiro incompleto'; end if;
  begin
    perform public.manage_contracted_billing(a_contract,a_item,'terms',jsonb_build_object('date',revision_date,'mode','training','unitPrice',999,'quantityLimit',2));
    raise exception 'Revisão retroativa permitida';
  exception when check_violation then null;
  end;

  perform public.change_dedicated_contract_status(a_contract,'suspended','Suspensão de teste');
  if public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'read')#>>'{bulletin,state}'<>'received' then
    raise exception 'Suspensão alterou histórico de competência';
  end if;
  begin
    perform public.manage_contracted_billing(a_contract,a_item,'source',jsonb_build_object('date',revision_date+1,'quantity',1,'reference','QA suspenso'));
    raise exception 'Contrato suspenso aceitou lançamento';
  exception when check_violation then null;
  end;
  perform public.change_dedicated_contract_status(a_contract,'active','Reativação de teste');
  if (select count(*) from public.contracted_service_activations where contract_id=a_contract)<>3 then raise exception 'Reativação duplicou execução'; end if;

  -- QA users created only inside the rollback transaction.
  insert into auth.users(id,email,email_confirmed_at)
    values(gen_random_uuid(),'qa-manager-'||trial||'@example.invalid',now()) returning id into portal_user;
  insert into auth.users(id,email,email_confirmed_at)
    values(gen_random_uuid(),'qa-candidate-'||trial||'@example.invalid',now()) returning id into candidate;
  insert into public.customer_portal_members(organization_id,customer_id,user_id,role_key,created_by,updated_by)
  select a_env,operational_customer_id,portal_user,'manager',actor,actor from public.customer_operational_accounts where environment_id=a_env
  returning id into membership;
  perform set_config('request.jwt.claim.sub',portal_user::text,true);
  set local role authenticated;
  request:=public.request_customer_access(membership,'qa-candidate-'||trial||'@example.invalid','access');
  if jsonb_array_length(public.portal_dedicated_services(a_env))<>3 then raise exception 'Portal sem serviços dedicados'; end if;
  begin
    perform public.portal_dedicated_services(b_env);
    raise exception 'Portal cruza empresa';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.assign_requested_customer_access(request,'manager');
    raise exception 'Portal atribuiu privilégios';
  exception when insufficient_privilege then null;
  end;
  reset role;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  perform public.review_customer_access(request,'accepted');
  if public.customer_access_invitation_target(request) is not null then raise exception 'Identidade confirmada recebeu convite novo'; end if;
  membership:=public.assign_requested_customer_access(request,'viewer');
  if not exists(select 1 from public.customer_portal_members where id=membership and organization_id=a_env and user_id=candidate and role_key='viewer') then
    raise exception 'Acesso não vinculado ao cliente operacional';
  end if;
  if exists(select 1 from public.organization_members where user_id=candidate) then raise exception 'Portal recebeu associação interna'; end if;

  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',a_sid)::text,true);
  set local role authenticated;
  if not exists(select 1 from public.service_execution_instances where id=a_exec)
     or exists(select 1 from public.service_execution_instances where id=b_exec)
     or exists(select 1 from public.contracts where id=a_contract) then raise exception 'A leu fora do seu escopo'; end if;
  begin
    perform public.contract_monthly_bulletin(a_contract,date_trunc('month',revision_date)::date,'read');
    raise exception 'Financeiro exposto à execução';
  exception when insufficient_privilege or no_data_found then null;
  end;
  reset role;

  perform set_config('request.jwt.claim.sub',member_b::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',b_sid)::text,true);
  set local role authenticated;
  if not exists(select 1 from public.service_execution_instances where id=b_exec)
     or exists(select 1 from public.service_execution_instances where id=a_exec)
     or exists(select 1 from public.implementations where id=iso_impl) then raise exception 'B leu fora do seu escopo'; end if;
  begin
    perform public.activate_contracted_service(a_contract,a_item);
    raise exception 'Ativação cruzada permitida';
  exception when insufficient_privilege or no_data_found then null;
  end;
  reset role;
end $test$;
rollback;
