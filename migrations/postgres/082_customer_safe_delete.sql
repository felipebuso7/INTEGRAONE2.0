-- Exclusão segura de clientes. Nunca remove dados físicos.
-- Registros vinculados ou sem vínculos são preservados por arquivamento.

create or replace function public.delete_or_archive_customer(p_customer_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_customer public.customers%rowtype;
  v_count bigint := 0;
  v_has_dependency boolean := false;
  v_table text;
  v_column text;
  v_refs jsonb := jsonb_build_object(
    'customer_contacts','customer_id',
    'contracts','customer_id',
    'projects','client_id',
    'implementations','customer_id',
    'service_execution_instances','customer_id',
    'documents','customer_id',
    'trainings','customer_id',
    'allocations','customer_id',
    'measurements','customer_id',
    'bulletins','customer_id'
  );
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org, array['admin','manager']) then
    raise exception using errcode='42501', message='Permissão insuficiente.';
  end if;
  select * into v_customer from public.customers where id=p_customer_id and organization_id=v_org for update;
  if not found then raise exception using errcode='P0002', message='Cliente não encontrado.'; end if;
  if v_customer.status='archived' then
    return jsonb_build_object('action','archived','customer',to_jsonb(v_customer),'alreadyArchived',true);
  end if;

  if v_customer.source_lead_id is not null then v_has_dependency := true; end if;
  for v_table, v_column in select key, value from jsonb_each_text(v_refs) loop
    if to_regclass('public.' || v_table) is not null and exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name=v_table and column_name='organization_id'
    ) and exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name=v_table and column_name=v_column
    ) then
      execute format('select count(*) from public.%I where organization_id=$1 and %I=$2', v_table, v_column)
        into v_count using v_org, p_customer_id;
      if v_count > 0 then
        v_has_dependency := true;
        update public.customers set status='archived', archived_at=coalesce(archived_at,now()), updated_at=now() where id=p_customer_id and organization_id=v_org;
        insert into public.audit_events(actor_user_id, organization_id, event_type, metadata_json)
          values (auth.uid(),v_org,'customer_archived',jsonb_build_object('customer_id',p_customer_id,'reason','linked_records','table',v_table));
        select * into v_customer from public.customers where id=p_customer_id and organization_id=v_org;
        return jsonb_build_object('action','archived','customer',to_jsonb(v_customer),'reason','linked_records');
      end if;
    end if;
  end loop;
  if v_has_dependency then
    update public.customers set status='archived', archived_at=coalesce(archived_at,now()), updated_at=now() where id=p_customer_id and organization_id=v_org;
    select * into v_customer from public.customers where id=p_customer_id and organization_id=v_org;
    return jsonb_build_object('action','archived','customer',to_jsonb(v_customer),'reason','history');
  end if;

  update public.customers set status='archived', archived_at=coalesce(archived_at,now()), updated_at=now() where id=p_customer_id and organization_id=v_org;
  insert into public.audit_events(actor_user_id, organization_id, event_type, metadata_json)
    values (auth.uid(),v_org,'customer_deleted',jsonb_build_object('customer_id',p_customer_id,'legal_name',v_customer.legal_name,'strategy','archived_without_physical_delete'));
  select * into v_customer from public.customers where id=p_customer_id and organization_id=v_org;
  return jsonb_build_object('action','archived','customer',to_jsonb(v_customer),'reason','safe_archive');
end;
$$;

revoke all on function public.delete_or_archive_customer(uuid) from public;
grant execute on function public.delete_or_archive_customer(uuid) to authenticated;
