-- Contract terms are versioned separately from eligible measurement sources.
-- Payment dates are independent from service delivery dates.
create table public.contract_commercial_terms (
  organization_id uuid not null,
  contract_id uuid not null,
  revision integer not null check (revision > 0),
  effective_from date not null,
  mode text not null check (mode in ('fixed','monthly','installments','hours','allocation','training','delivery','custom')),
  agreement_total numeric(14,2) not null check (agreement_total >= 0),
  installments jsonb not null check (jsonb_typeof(installments) = 'array'),
  conditions text not null,
  reason text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (contract_id,revision),
  foreign key (contract_id,organization_id) references public.contracts(id,organization_id)
);
alter table public.contract_commercial_terms enable row level security;
revoke all on public.contract_commercial_terms from public,anon,authenticated;

create function public.manage_contract_commercial_terms(p_contract uuid,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid := public.active_org_id();
  actor uuid := auth.uid();
  contract public.contracts%rowtype;
  next_revision integer;
  effective_date date;
  installments jsonb;
  installment jsonb;
  amount numeric;
  total numeric := 0;
  entry_date date;
  normalized jsonb := '[]';
  mode text;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then
    raise insufficient_privilege;
  end if;
  select * into strict contract from public.contracts where id=p_contract and organization_id=org for update;
  if p_data is null then
    return coalesce((select jsonb_agg(to_jsonb(t) - array['organization_id','contract_id','created_by'] order by revision desc)
      from public.contract_commercial_terms t where t.contract_id=contract.id and t.organization_id=org),'[]');
  end if;
  if contract.status not in ('draft','active','suspended') then
    raise check_violation using message='Este contrato não admite novas condições.';
  end if;
  next_revision := coalesce((select max(revision) from public.contract_commercial_terms t
    where t.contract_id=contract.id and t.organization_id=org),0)+1;
  if (p_data->>'revision')::integer is distinct from next_revision-1 then
    raise serialization_failure using message='Outra revisão foi salva. Reabra o contrato.';
  end if;
  effective_date := nullif(p_data->>'effectiveFrom','')::date;
  if effective_date is null or effective_date < contract.start_date
    or (next_revision>1 and (effective_date<current_date or exists(select 1
      from public.contract_commercial_terms t where t.contract_id=contract.id and t.revision=next_revision-1
        and t.effective_from>=effective_date))) then
    raise check_violation using message='Informe vigência inicial válida. O aditivo deve suceder a revisão anterior.';
  end if;
  mode := p_data->>'mode';
  installments := p_data->'installments';
  if length(trim(coalesce(p_data->>'reason',''))) not between 3 and 1000
    or length(coalesce(p_data->>'conditions','')) > 4000
    or jsonb_typeof(installments) is distinct from 'array' then
    raise check_violation using message='Informe a justificativa e as condições válidas.';
  end if;
  if jsonb_array_length(installments)>120 or (mode='installments' and jsonb_array_length(installments)=0) then
    raise check_violation using message='Informe entre 1 e 120 parcelas para o parcelamento personalizado.';
  end if;
  for installment in select value from jsonb_array_elements(installments) loop
    entry_date := (installment->>'dueDate')::date;
    if entry_date is null or entry_date < contract.start_date or (installment->>'amount') is null
      or (installment->>'amount') !~ '^[0-9]{1,12}(\.[0-9]{1,2})?$' then
      raise check_violation using message='Informe vencimentos e valores monetários válidos.';
    end if;
    amount := (installment->>'amount')::numeric;
    if amount<=0 then raise check_violation using message='O valor da parcela deve ser positivo.'; end if;
    total := total+amount;
    normalized := normalized || jsonb_build_array(jsonb_build_object('dueDate',entry_date,'amount',amount));
  end loop;
  if jsonb_array_length(normalized)>0 and total<>contract.total_amount then
    raise check_violation using message='A soma das parcelas deve corresponder ao valor contratado.';
  end if;
  insert into public.contract_commercial_terms values(org,contract.id,next_revision,effective_date,mode,
    contract.total_amount,normalized,coalesce(p_data->>'conditions',''),trim(p_data->>'reason'),actor,now());
  return jsonb_build_object('revision',next_revision);
end $$;
revoke all on function public.manage_contract_commercial_terms(uuid,jsonb) from public,anon;
grant execute on function public.manage_contract_commercial_terms(uuid,jsonb) to authenticated;

-- Editing the summary must not recalculate the service at today's LPU price.
create function public.update_contract_summary(p_contract uuid,p_data jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid := public.active_org_id();
  actor uuid := auth.uid();
  agreement public.contracts%rowtype;
  previous public.contracts%rowtype;
  start_on date := (p_data->>'start_date')::date;
  end_on date := nullif(p_data->>'end_date','')::date;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  select * into strict previous from public.contracts where id=p_contract and organization_id=org for update;
  if previous.status<>'draft' then raise check_violation using message='Use o histórico de aditivos para contratos em execução.'; end if;
  if start_on is null or end_on<start_on or length(trim(coalesce(p_data->>'contract_number',''))) not between 1 and 80
    or (start_on<>previous.start_date and exists(select 1 from public.contract_commercial_terms t where t.contract_id=p_contract)) then
    raise check_violation using message='Confira o número e a vigência. O início é preservado após configurar parcelas.';
  end if;
  update public.contracts set contract_number=trim(p_data->>'contract_number'),start_date=start_on,end_date=end_on,
    notes=p_data->>'notes',version=version+1,updated_at=now(),updated_by=actor
    where id=p_contract and organization_id=org returning * into agreement;
  insert into public.contract_change_history(organization_id,contract_id,version,action,changed_by,snapshot)
    values(org,agreement.id,agreement.version,'updated',actor,jsonb_build_object('before',to_jsonb(previous),'after',to_jsonb(agreement)));
  return to_jsonb(agreement);
end $$;
revoke all on function public.update_contract_summary(uuid,jsonb) from public,anon;
grant execute on function public.update_contract_summary(uuid,jsonb) to authenticated;

-- Prevent legacy item replacement from invalidating the recorded payment plan.
create function public.guard_contract_scheduled_total() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if (new.total_amount,new.customer_id,new.start_date) is distinct from
     (old.total_amount,old.customer_id,old.start_date)
     and exists(select 1 from public.contract_commercial_terms t
                where t.contract_id=old.id and t.organization_id=old.organization_id) then
    raise check_violation using message='O cliente, o início e o total são preservados após registrar condições comerciais.';
  end if;
  return new;
end $$;
create trigger contract_scheduled_total_guard before update of total_amount,customer_id,start_date on public.contracts
for each row execute function public.guard_contract_scheduled_total();
revoke all on function public.guard_contract_scheduled_total() from public,anon,authenticated;
