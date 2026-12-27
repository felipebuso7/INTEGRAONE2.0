create function public.sync_catalog_service_version(p_service public.services) returns void
language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare published_version uuid;
begin
  if p_service.standard_id is not null then
    select v.id into published_version from public.standard_versions v
    where v.organization_id=p_service.organization_id and v.standard_scope='tenant'
      and v.standard_id=p_service.standard_id and v.status='active'
    order by v.version desc limit 1;
    if published_version is null then
      raise check_violation using message='A norma vinculada precisa de uma versão publicada.';
    end if;
  elsif p_service.execution_model_code='IMPLANTACAO_ISO' then
    raise check_violation using message='Selecione uma versão publicada da norma.';
  end if;
  update public.service_standard_links set status='inactive'
  where organization_id=p_service.organization_id and service_id=p_service.id and status='active'
    and standard_id is distinct from p_service.standard_id;
  if published_version is not null then
    insert into public.service_standard_links(organization_id,service_id,standard_id,standard_scope,standard_version_id,created_by)
    values(p_service.organization_id,p_service.id,p_service.standard_id,'tenant',published_version,auth.uid())
    on conflict(organization_id,service_id,standard_id) where status='active' do update
      set standard_version_id=excluded.standard_version_id;
  end if;
end $$;
revoke all on function public.sync_catalog_service_version(public.services) from public,anon,authenticated;

create or replace function public.create_service_with_execution_version(
  p_category_id uuid, p_code text, p_name text, p_description text, p_billing_unit text,
  p_periodicity text, p_default_term_days integer, p_reference_price numeric,
  p_minimum_price numeric, p_valid_from date, p_valid_until date, p_standard_id uuid, p_execution_model_code text
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_result jsonb; v_service public.services%rowtype;
begin
  if p_standard_id is not null and not exists (
    select 1 from public.standards s where s.id=p_standard_id and s.scope='tenant' and s.organization_id=v_org and s.status='active'
  ) then raise exception using errcode='P0002', message='Norma ativa não encontrada na organização.'; end if;
  v_result := public.create_service_with_history(p_category_id,p_code,p_name,p_description,p_billing_unit,p_periodicity,p_default_term_days,p_reference_price,p_minimum_price,p_valid_from,p_valid_until);
  select s.* into v_service
  from public.services s
  where s.id=(v_result->'service'->>'id')::uuid and s.organization_id=v_org;
  update public.services set standard_id=p_standard_id, execution_model_code=p_execution_model_code, updated_at=now(), updated_by=auth.uid() where id=v_service.id and organization_id=v_org returning * into v_service;
  perform public.sync_catalog_service_version(v_service);
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;

create or replace function public.update_service_with_execution_version(
  p_service_id uuid, p_category_id uuid, p_code text, p_name text, p_description text,
  p_billing_unit text, p_periodicity text, p_default_term_days integer,
  p_reference_price numeric, p_minimum_price numeric, p_status text,
  p_valid_from date, p_valid_until date, p_standard_id uuid, p_execution_model_code text
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_result jsonb; v_service public.services%rowtype;
begin
  if p_standard_id is not null and not exists (
    select 1 from public.standards s where s.id=p_standard_id and s.scope='tenant' and s.organization_id=v_org and s.status='active'
  ) then raise exception using errcode='P0002', message='Norma ativa não encontrada na organização.'; end if;
  v_result := public.update_service_with_history(p_service_id,p_category_id,p_code,p_name,p_description,p_billing_unit,p_periodicity,p_default_term_days,p_reference_price,p_minimum_price,p_status,p_valid_from,p_valid_until);
  update public.services set standard_id=p_standard_id, execution_model_code=p_execution_model_code, updated_at=now(), updated_by=auth.uid() where id=p_service_id and organization_id=v_org returning * into v_service;
  perform public.sync_catalog_service_version(v_service);
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;

revoke all on function public.create_service_with_execution_version(uuid,text,text,text,text,text,integer,numeric,numeric,date,date,uuid,text) from public,anon;
grant execute on function public.create_service_with_execution_version(uuid,text,text,text,text,text,integer,numeric,numeric,date,date,uuid,text) to authenticated;
revoke all on function public.update_service_with_execution_version(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date,uuid,text) from public,anon;
grant execute on function public.update_service_with_execution_version(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date,uuid,text) to authenticated;
