-- Central operational overview with scoped detail and aggregate-only legacy inventory.
create function public.gi_central_portfolio() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id();
begin
 if not public.gi_platform_admin() then raise insufficient_privilege;end if;
 return jsonb_build_object(
  'customers',(select count(*) from public.customers where organization_id=org and status<>'archived'),
  'contracts',(select count(*) from public.contracts where organization_id=org and status<>'archived'),
  'environments',(select count(*) from public.customer_environments where organization_id=org),
  'active_services',(select count(*) from public.contracted_service_activations a
    join public.contracts c on c.organization_id=a.organization_id and c.id=a.contract_id
    where a.organization_id=org and c.status='active'),
  'legacy',coalesce((select jsonb_agg(to_jsonb(legacy) order by legacy.customers desc,legacy.name)
    from (
      select o.name,
        (select count(*) from public.customers c where c.organization_id=o.id and c.status<>'archived') customers,
        (select count(*) from public.contracts c where c.organization_id=o.id and c.status<>'archived') contracts,
        (select count(*) from public.implementations i where i.organization_id=o.id and i.archived_at is null) implementations
      from public.organizations o
      where o.id<>org and not exists(select from public.customer_environments env where env.environment_id=o.id)
        and exists(select from public.customers c where c.organization_id=o.id and c.status<>'archived')
    ) legacy),'[]'));
end $$;

create function public.gi_central_customer_execution(p_customer uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); env uuid;
begin
 if not public.gi_platform_admin() then raise insufficient_privilege;end if;
 if not exists(select from public.customers where id=p_customer and organization_id=org and status<>'archived')
 then raise no_data_found;end if;
 select environment_id into env from public.customer_environments where customer_id=p_customer and organization_id=org;
 return jsonb_build_object(
  'environment', (select jsonb_build_object('id',o.id,'name',o.name,'can_open',o.status='active' and exists(
    select from public.organization_members m where m.organization_id=o.id and m.user_id=auth.uid() and m.status='active'))
    from public.organizations o where o.id=env),
  'services',coalesce((select jsonb_agg(jsonb_build_object('service',e.service_name,'executionStatus',e.status,
    'contract',c.contract_number,'contractStatus',c.status,'implementation',i.name,'progress',i.progress)
    order by a.activated_at desc,a.id)
    from public.contracted_service_activations a
    join public.contracts c on c.organization_id=org and c.id=a.contract_id and c.customer_id=p_customer
    join public.service_execution_instances e on e.activation_id=a.id and e.organization_id=env
    left join public.implementations i on i.activation_id=a.id and i.organization_id=env and i.archived_at is null
    where a.organization_id=org and a.customer_id=p_customer and a.environment_id=env),'[]')
 );
end $$;
revoke all on function public.gi_central_portfolio(),public.gi_central_customer_execution(uuid) from public,anon,service_role;
grant execute on function public.gi_central_portfolio(),public.gi_central_customer_execution(uuid) to authenticated;
