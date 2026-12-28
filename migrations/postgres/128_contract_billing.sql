-- Condições financeiras por item são revisões comerciais da operação central.
create table public.contracted_billing_terms (
  id uuid primary key default gen_random_uuid(),
  activation_id uuid not null references public.contracted_service_activations(id),
  effective_from date not null,
  effective_until date,
  mode text not null check (mode in ('fixed','monthly','hours','delivery','training','allocation')),
  unit_price numeric(14,2) not null check (unit_price>=0),
  quantity_limit numeric(14,3) not null check (quantity_limit>0),
  conditions text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(activation_id,effective_from),
  unique(id,activation_id),
  check (effective_until is null or effective_until>=effective_from)
);
create table public.contracted_billing_sources (
  id uuid primary key default gen_random_uuid(),
  activation_id uuid not null references public.contracted_service_activations(id),
  terms_id uuid not null,
  date_due date not null,
  source_key text not null check(length(trim(source_key)) between 1 and 200),
  quantity numeric(14,3) not null check(quantity>0),
  recorded_by uuid not null references auth.users(id),
  recorded_at timestamptz not null default now(),
  unique(activation_id,source_key),
  unique(id,activation_id),
  foreign key(terms_id,activation_id) references public.contracted_billing_terms(id,activation_id)
);
create index contracted_billing_sources_dates on public.contracted_billing_sources(activation_id,date_due);
create table public.contract_monthly_bulletins (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  contract_id uuid not null,
  customer_id uuid not null,
  competence date not null check (extract(day from competence)=1),
  state text not null default 'review' check(state in ('review','approved','invoiced','received')),
  total numeric(14,2) not null check(total>0),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(organization_id,contract_id,competence),
  foreign key(contract_id,organization_id,customer_id) references public.contracts(id,organization_id,customer_id)
);
create table public.contract_monthly_bulletin_lines (
  bulletin_id uuid not null references public.contract_monthly_bulletins(id),
  source_id uuid primary key references public.contracted_billing_sources(id),
  service_name text not null,
  date_due date not null,
  modality text not null,
  quantity numeric(14,3) not null,
  unit_price numeric(14,2) not null,
  amount numeric(14,2) not null check(amount>0)
);
create index contract_monthly_bulletin_lines_parent on public.contract_monthly_bulletin_lines(bulletin_id);
create table public.contract_financial_history (
  id bigint generated always as identity primary key,
  bulletin_id uuid not null references public.contract_monthly_bulletins(id),
  state text not null,
  reference text,
  actor uuid not null references auth.users(id),
  recorded_at timestamptz not null default now()
);
alter table public.contracted_billing_terms enable row level security;
alter table public.contracted_billing_sources enable row level security;
alter table public.contract_monthly_bulletins enable row level security;
alter table public.contract_monthly_bulletin_lines enable row level security;
alter table public.contract_financial_history enable row level security;
revoke all on public.contracted_billing_terms,public.contracted_billing_sources,public.contract_monthly_bulletins,
  public.contract_monthly_bulletin_lines,public.contract_financial_history from public,anon,authenticated;

-- Contratos dedicados mudam de estado sem recriar itens nem alterar o passado.
create table public.contract_status_events (
  id bigint generated always as identity primary key,
  contract_id uuid not null,
  organization_id uuid not null,
  state text not null,
  effective_on date not null,
  reason text,
  changed_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key(contract_id,organization_id) references public.contracts(id,organization_id)
);
create index contract_status_events_timeline on public.contract_status_events(organization_id,contract_id,effective_on desc,id desc);
alter table public.contract_status_events enable row level security;
revoke all on public.contract_status_events from public,anon,authenticated;

create function public.record_contract_status_event() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if tg_op='UPDATE' and new.status is not distinct from old.status then return new; end if;
  insert into public.contract_status_events(contract_id,organization_id,state,effective_on,changed_by)
  values(new.id,new.organization_id,new.status,
    (now() at time zone 'America/Sao_Paulo')::date,
    coalesce(auth.uid(),new.updated_by));
  return new;
end $$;
create trigger contract_status_history_128 after insert or update of status on public.contracts
for each row execute function public.record_contract_status_event();

create function public.change_dedicated_contract_status(p_contract uuid,p_state text,p_reason text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); actor uuid:=auth.uid(); agreement public.contracts%rowtype; version_id integer;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  if p_state is null or p_state not in ('active','suspended','cancelled','completed') or length(trim(coalesce(p_reason,''))) not between 3 and 1000 then
    raise invalid_parameter_value using message='Informe o status e uma justificativa.';
  end if;
  select * into strict agreement from public.contracts where id=p_contract and organization_id=org for update;
  if agreement.status=p_state then return to_jsonb(agreement); end if;
  if not ((agreement.status in ('draft','suspended') and p_state='active') or
    (agreement.status='active' and p_state in ('suspended','cancelled','completed')) or
    (agreement.status in ('draft','suspended') and p_state='cancelled')) then
    raise check_violation using message='O contrato não permite essa transição.';
  end if;
  if p_state='active' and not exists(select 1 from public.contract_items where contract_id=agreement.id
    and organization_id=org and status='active') then raise check_violation using message='Inclua ao menos um serviço para ativar.'; end if;
  update public.contracts set status=p_state,version=version+1,updated_at=now(),updated_by=actor
    where id=agreement.id and organization_id=org returning * into agreement;
  update public.contract_status_events set reason=trim(p_reason) where id=(
    select max(e.id) from public.contract_status_events e where e.organization_id=org and e.contract_id=agreement.id);
  version_id:=agreement.version;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot)
  values(org,agreement.id,version_id,'updated',actor,jsonb_build_object('status',p_state,'reason',trim(p_reason)));
  return to_jsonb(agreement);
end $$;
revoke all on function public.change_dedicated_contract_status(uuid,text,text) from public,anon;
grant execute on function public.change_dedicated_contract_status(uuid,text,text) to authenticated;

create function public.manage_contracted_billing(p_contract uuid,p_item uuid,p_operation text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid:=public.active_org_id(); actor uuid:=auth.uid();
  agreement public.contracts%rowtype; activation public.contracted_service_activations%rowtype;
  terms public.contracted_billing_terms%rowtype; src public.contracted_billing_sources%rowtype;
  entry_date date; until_date date; units numeric(14,3); price numeric(14,2); capacity numeric(14,3);
  source_ref text:=nullif(trim(p_data->>'reference'),''); result jsonb;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  select * into strict agreement from public.contracts where id=p_contract and organization_id=org for update;
  select * into strict activation from public.contracted_service_activations
    where contract_id=agreement.id and contract_item_id=p_item and organization_id=org;
  if p_operation='read' then
    select jsonb_build_object('terms',(select coalesce(jsonb_agg(t order by effective_from),'[]') from public.contracted_billing_terms t where activation_id=activation.id),
      'sources',(select coalesce(jsonb_agg(to_jsonb(s)||jsonb_build_object('measured',l.source_id is not null) order by s.date_due),'[]') from public.contracted_billing_sources s
        left join public.contract_monthly_bulletin_lines l on l.source_id=s.id where s.activation_id=activation.id))
      into result;
    return result;
  end if;
  entry_date:=(p_data->>'date')::date;
  if agreement.status<>'active' or entry_date is null or entry_date<agreement.start_date
     or (agreement.end_date is not null and entry_date>agreement.end_date) then
    raise check_violation using message='Informe uma data dentro da vigência do contrato ativo.';
  end if;
  if p_operation='terms' then
    until_date:=(p_data->>'until')::date;
    price:=(p_data->>'unitPrice')::numeric;
    capacity:=(p_data->>'quantityLimit')::numeric;
    if price is null or capacity is null or price<0 or capacity<=0 or price::text in ('NaN','Infinity') or capacity::text in ('NaN','Infinity')
      or (until_date is not null and (until_date<entry_date or (agreement.end_date is not null and until_date>agreement.end_date))) then
      raise invalid_parameter_value using message='Informe preço, limite e período válidos.';
    end if;
    if exists(select 1 from public.contracted_billing_sources where activation_id=activation.id and date_due>=entry_date) then
      raise check_violation using message='A revisão deve começar depois da última obrigação já registrada.';
    end if;
    insert into public.contracted_billing_terms(activation_id,effective_from,effective_until,mode,unit_price,quantity_limit,conditions,created_by)
    values(activation.id,entry_date,until_date,p_data->>'mode',price,capacity,coalesce(p_data->>'conditions',''),actor) returning * into terms;
    return to_jsonb(terms);
  end if;
  if p_operation is distinct from 'source' then raise invalid_parameter_value; end if;
  select * into terms from public.contracted_billing_terms where activation_id=activation.id and effective_from<=entry_date
    order by effective_from desc limit 1;
  if not found or (terms.effective_until is not null and entry_date>terms.effective_until) then
    raise check_violation using message='O serviço está sem condição de cobrança vigente nessa data.';
  end if;
  units:=(p_data->>'quantity')::numeric;
  if units is null or units<=0 or units::text in ('NaN','Infinity') then raise invalid_parameter_value using message='Informe uma quantidade válida.'; end if;
  if terms.mode='monthly' then
    if units<>1 then raise check_violation using message='Uma mensalidade tem quantidade igual a um.'; end if;
    source_ref:='monthly:'||to_char(entry_date,'YYYY-MM');
  end if;
  if source_ref is null then raise invalid_parameter_value using message='Identifique a parcela ou a evidência de execução.'; end if;
  select * into src from public.contracted_billing_sources where activation_id=activation.id and source_key=source_ref;
  if found then
    if (src.terms_id,src.date_due,src.quantity) is distinct from (terms.id,entry_date,units) then
      raise check_violation using message='A referência informada já foi utilizada em outro lançamento.';
    end if;
    return to_jsonb(src);
  end if;
  if exists(select 1 from public.contract_monthly_bulletins where organization_id=org and contract_id=agreement.id
     and competence=date_trunc('month',entry_date)::date) then
    raise check_violation using message='Já existe boletim para esta competência.';
  end if;
  if units+coalesce((select sum(quantity) from public.contracted_billing_sources where terms_id=terms.id),0)>terms.quantity_limit then
    raise check_violation using message='Quantidade superior ao saldo da condição contratual.';
  end if;
  insert into public.contracted_billing_sources(activation_id,terms_id,date_due,source_key,quantity,recorded_by)
  values(activation.id,terms.id,entry_date,source_ref,units,actor) returning * into src;
  return to_jsonb(src);
end $$;
revoke all on function public.manage_contracted_billing(uuid,uuid,text,jsonb) from public,anon;
grant execute on function public.manage_contracted_billing(uuid,uuid,text,jsonb) to authenticated;

create function public.contract_monthly_bulletin(p_contract uuid,p_competence date,p_operation text,p_reference text default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid:=public.active_org_id(); actor uuid:=auth.uid(); agreement public.contracts%rowtype;
  bm public.contract_monthly_bulletins%rowtype; value numeric(14,2); next_state text;
  result jsonb;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager','finance']) then raise insufficient_privilege; end if;
  if p_operation not in ('read','prepare','approve','invoice','receive') or p_operation is null then raise invalid_parameter_value; end if;
  if p_competence is null or extract(day from p_competence)<>1 then raise invalid_parameter_value using message='Use o primeiro dia da competência.'; end if;
  select * into strict agreement from public.contracts where id=p_contract and organization_id=org for update;
  select * into bm from public.contract_monthly_bulletins where organization_id=org and contract_id=agreement.id and competence=p_competence;
  if p_operation='prepare' and bm.id is null then
    if p_competence>date_trunc('month',current_date)::date then
      raise check_violation using message='Competências futuras não podem ser medidas.';
    end if;
    select sum(round(s.quantity*t.unit_price,2)) into value from public.contracted_billing_sources s
    join public.contracted_billing_terms t on t.id=s.terms_id
    join public.contracted_service_activations a on a.id=s.activation_id
    where a.contract_id=agreement.id and a.organization_id=org and s.date_due>=p_competence
      and s.date_due<p_competence+interval '1 month' and coalesce((select state from public.contract_status_events e where e.contract_id=agreement.id and e.organization_id=org and e.effective_on<=s.date_due order by e.effective_on desc,e.id desc limit 1),agreement.status)='active'
      and s.date_due<=coalesce(agreement.end_date,'infinity') and s.date_due>=agreement.start_date;
    if coalesce(value,0)=0 then return jsonb_build_object('bulletin',null,'reason','sem_valor_elegivel'); end if;
    insert into public.contract_monthly_bulletins(organization_id,contract_id,customer_id,competence,total,created_by)
    values(org,agreement.id,agreement.customer_id,p_competence,value,actor) returning * into bm;
    insert into public.contract_monthly_bulletin_lines(bulletin_id,source_id,service_name,date_due,modality,quantity,unit_price,amount)
    select bm.id,s.id,e.service_name,s.date_due,t.mode,s.quantity,t.unit_price,round(s.quantity*t.unit_price,2)
    from public.contracted_billing_sources s join public.contracted_billing_terms t on t.id=s.terms_id
    join public.contracted_service_activations a on a.id=s.activation_id join public.service_execution_instances e on e.activation_id=a.id
    where a.contract_id=agreement.id and a.organization_id=org and s.date_due>=p_competence
      and s.date_due<p_competence+interval '1 month' and coalesce((select state from public.contract_status_events e where e.contract_id=agreement.id and e.organization_id=org and e.effective_on<=s.date_due order by e.effective_on desc,e.id desc limit 1),agreement.status)='active'
      and s.date_due<=coalesce(agreement.end_date,'infinity') and s.date_due>=agreement.start_date
      and round(s.quantity*t.unit_price,2)>0;
    insert into public.contract_financial_history(bulletin_id,state,actor) values(bm.id,'review',actor);
  elsif p_operation not in ('read','prepare') then
    if bm.id is null then raise no_data_found; end if;
    if p_operation='approve' and not public.has_org_role(org,array['admin']) then raise insufficient_privilege; end if;
    if p_operation in ('invoice','receive') and not public.has_org_role(org,array['admin','finance']) then raise insufficient_privilege; end if;
    next_state:=case when bm.state='review' and p_operation='approve' then 'approved'
      when bm.state='approved' and p_operation='invoice' then 'invoiced'
      when bm.state='invoiced' and p_operation='receive' then 'received' end;
    if next_state is null or (p_operation in ('invoice','receive') and length(trim(coalesce(p_reference,''))) not between 1 and 200) then
      raise check_violation using message='A transição exige estado anterior e referência documental válida.';
    end if;
    update public.contract_monthly_bulletins set state=next_state where id=bm.id returning * into bm;
    insert into public.contract_financial_history(bulletin_id,state,reference,actor)
    values(bm.id,next_state,nullif(trim(p_reference),''),actor);
  end if;
  if bm.id is null then return jsonb_build_object('bulletin',null); end if;
  select jsonb_build_object('bulletin',to_jsonb(bm),'contractNumber',agreement.contract_number,
    'customerName',(select legal_name from public.customers where id=agreement.customer_id and organization_id=org),
    'lines',(select jsonb_agg(l order by l.date_due,l.source_id) from public.contract_monthly_bulletin_lines l where bulletin_id=bm.id),
    'history',(select jsonb_agg(h order by h.id) from public.contract_financial_history h where bulletin_id=bm.id)) into result;
  return result;
end $$;
revoke all on function public.contract_monthly_bulletin(uuid,date,text,text) from public,anon;
grant execute on function public.contract_monthly_bulletin(uuid,date,text,text) to authenticated;

-- Um contrato dedicado fecha exclusivamente no livro mensal consolidado.
create function public.guard_legacy_measurement_for_dedicated_contract() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if exists(select 1 from public.contracted_service_activations where contract_id=new.contract_id and organization_id=new.organization_id) then
    raise check_violation using message='Use o boletim mensal consolidado para medir serviços deste contrato.';
  end if;
  return new;
end $$;
create trigger dedicated_contract_measurement_guard before insert or update of contract_id,organization_id on public.measurement_competencies
for each row execute function public.guard_legacy_measurement_for_dedicated_contract();
