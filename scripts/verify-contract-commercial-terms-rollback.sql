begin;
do $test$
declare
  owner record;
  outsider uuid := gen_random_uuid();
  session_id uuid := gen_random_uuid();
  client_id uuid;
  agreement_id uuid;
  revisions jsonb;
  payment_plan jsonb;
  input jsonb;
begin
  select m.organization_id,m.user_id into strict owner from public.organization_members m
    where m.status='active' and coalesce(m.profile_key,m.role_key)='admin' limit 1;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id)
    values(session_id,owner.user_id,owner.organization_id);
  perform set_config('request.jwt.claim.sub',owner.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',session_id)::text,true);
  insert into public.customers(organization_id,legal_name,responsible_user_id,converted_by)
    values(owner.organization_id,'Ensaio financeiro '||gen_random_uuid(),owner.user_id,owner.user_id)
    returning id into client_id;
  insert into public.contracts(organization_id,customer_id,contract_number,start_date,end_date,total_amount,status,created_by,updated_by)
    values(owner.organization_id,client_id,'QA-TERMOS-'||gen_random_uuid(),current_date,
      (current_date+interval '18 months')::date,50000,'draft',owner.user_id,owner.user_id)
    returning id into agreement_id;
  select jsonb_agg(jsonb_build_object('dueDate',(current_date+(i+11)*interval '1 month')::date,
    'amount',case when i=1 then 4000 when i=10 then 6000 else 5000 end) order by i)
    into payment_plan from generate_series(1,10) i;
  input:=jsonb_build_object('revision',0,'effectiveFrom',current_date,'mode','installments',
    'reason','Condições iniciais de homologação','installments',payment_plan);
  begin
    perform public.manage_contract_commercial_terms(agreement_id,input||jsonb_build_object('installments',
      jsonb_build_array(jsonb_build_object('dueDate',current_date,'amount',49999.99))));
    raise exception 'Soma incorreta aceita';
  exception when check_violation then null;
  end;
  perform public.manage_contract_commercial_terms(agreement_id,input);
  begin
    perform public.manage_contract_commercial_terms(agreement_id,input);
    raise exception 'Reenvio criou revisão';
  exception when serialization_failure then null;
  end;
  perform public.manage_contract_commercial_terms(agreement_id,input||jsonb_build_object(
    'revision',1,'effectiveFrom',current_date+1,'reason','Aditivo de condições de pagamento'));
  revisions:=public.manage_contract_commercial_terms(agreement_id);
  if jsonb_array_length(revisions)<>2 or revisions->1->'installments'<>payment_plan
    or jsonb_array_length(revisions->0->'installments')<>10 then
    raise exception 'Parcelas ou histórico divergentes';
  end if;
  perform public.update_contract_summary(agreement_id,jsonb_build_object('contract_number','QA-REV-'||gen_random_uuid(),
    'start_date',current_date,'end_date',(current_date+interval '18 months')::date,'notes','Objeto de homologação'));
  if (select total_amount from public.contracts where id=agreement_id)<>50000 then raise exception 'Resumo alterou o total'; end if;
  begin
    update public.contracts set total_amount=100 where id=agreement_id;
    raise exception 'Alteração retroativa de total aceita';
  exception when check_violation then null;
  end;
  perform set_config('request.jwt.claim.sub',outsider::text,true);
  begin
    perform public.manage_contract_commercial_terms(agreement_id);
    raise exception 'Identidade externa leu as condições';
  exception when insufficient_privilege then null;
  end;
end
$test$;
rollback;
