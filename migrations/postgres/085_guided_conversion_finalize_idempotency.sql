-- Torna a confirmação final da conversão guiada idempotente.
-- Um retry após perda de rede retorna o mesmo resultado sem duplicar auditoria.

create or replace function public.finalize_guided_lead_conversion(p_lead_id uuid, p_customer_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_customer public.customers%rowtype;
  v_lead public.leads%rowtype;
  v_contract_id uuid;
  v_item_id uuid;
  v_execution_id uuid;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  select * into v_customer from public.customers where id=p_customer_id and organization_id=v_org and source_lead_id=p_lead_id for update;
  if not found then raise exception using errcode='P0002', message='Configuração do cliente não encontrada.'; end if;
  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Lead não encontrado.'; end if;
  select c.id, ci.id into v_contract_id, v_item_id
    from public.contracts c join public.contract_items ci on ci.contract_id=c.id and ci.organization_id=c.organization_id
   where c.organization_id=v_org and c.customer_id=p_customer_id and c.status <> 'archived' and ci.status='active'
   order by c.created_at desc limit 1;
  if v_contract_id is null or v_item_id is null then raise exception using errcode='22023', message='Cadastre o contrato e o primeiro serviço antes de concluir a conversão.'; end if;
  select id into v_execution_id from public.service_execution_instances where organization_id=v_org and contract_item_id=v_item_id limit 1;
  if v_execution_id is null then raise exception using errcode='22023', message='A execução operacional do serviço ainda não foi criada.'; end if;

  if v_customer.conversion_setup_status='complete' and v_lead.conversion_status='converted' then
    return jsonb_build_object('completed',true,'already_completed',true,'customer_id',p_customer_id,'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id);
  end if;
  update public.customers set conversion_setup_status='complete', updated_at=now() where id=p_customer_id and organization_id=v_org;
  update public.leads set conversion_status='converted', converted_at=coalesce(converted_at,now()), converted_by=coalesce(converted_by,auth.uid()), updated_by=auth.uid(), updated_at=now() where id=p_lead_id and organization_id=v_org;
  insert into public.audit_events(actor_user_id, organization_id, event_type, metadata_json)
    values (auth.uid(),v_org,'lead_conversion_completed',jsonb_build_object('lead_id',p_lead_id,'customer_id',p_customer_id,'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id));
  return jsonb_build_object('completed',true,'customer_id',p_customer_id,'contract_id',v_contract_id,'contract_item_id',v_item_id,'execution_id',v_execution_id);
end;
$$;

revoke all on function public.finalize_guided_lead_conversion(uuid,uuid) from public;
grant execute on function public.finalize_guided_lead_conversion(uuid,uuid) to authenticated;
