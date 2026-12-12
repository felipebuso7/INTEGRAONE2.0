-- Corrige operações que exigem atomicidade e validação server-side.
-- Não remove dados, tabelas ou policies.

create or replace function public.create_organization_for_current_user(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid := gen_random_uuid();
  v_slug text;
  v_org public.organizations%rowtype;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Nome da organização inválido.' using errcode='22023'; end if;
  v_slug := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || left(v_id::text, 8);
  insert into public.organizations(id,name,slug,created_by) values(v_id,trim(p_name),v_slug,auth.uid()) returning * into v_org;
  insert into public.organization_members(organization_id,user_id,role_key,profile_key,status) values(v_id,auth.uid(),'admin','admin','active');
  insert into public.user_active_organizations(user_id,organization_id) values(auth.uid(),v_id)
    on conflict (user_id) do update set organization_id=excluded.organization_id,updated_at=now();
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),v_id,'organization_created','{}'::jsonb);
  return jsonb_build_object('organization',to_jsonb(v_org));
end;
$$;
revoke all on function public.create_organization_for_current_user(text) from public;
grant execute on function public.create_organization_for_current_user(text) to authenticated;

create or replace function public.create_service_with_history(
  p_category_id uuid, p_code text, p_name text, p_description text, p_billing_unit text,
  p_periodicity text, p_default_term_days integer, p_reference_price numeric,
  p_minimum_price numeric, p_valid_from date, p_valid_until date
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_service public.services%rowtype;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager']) then raise exception 'Permissão insuficiente.' using errcode='42501'; end if;
  if p_minimum_price > p_reference_price then raise exception 'Preço abaixo do mínimo exige permissão.' using errcode='42501'; end if;
  if p_category_id is not null and not exists(select 1 from public.service_categories where id=p_category_id and organization_id=v_org and status<>'archived') then raise exception 'Categoria inválida.' using errcode='22023'; end if;
  insert into public.services(organization_id,category_id,code,name,description,billing_unit,periodicity,default_term_days,reference_price,minimum_price,valid_from,valid_until,created_by,updated_by)
    values(v_org,p_category_id,upper(trim(p_code)),trim(p_name),p_description,trim(p_billing_unit),p_periodicity,p_default_term_days,p_reference_price,p_minimum_price,coalesce(p_valid_from,current_date),p_valid_until,auth.uid(),auth.uid()) returning * into v_service;
  insert into public.service_price_history(organization_id,service_id,reference_price,minimum_price,periodicity,version,effective_from,changed_by)
    values(v_org,v_service.id,p_reference_price,p_minimum_price,p_periodicity,1,v_service.valid_from,auth.uid());
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;
revoke all on function public.create_service_with_history(uuid,text,text,text,text,text,integer,numeric,numeric,date,date) from public;
grant execute on function public.create_service_with_history(uuid,text,text,text,text,text,integer,numeric,numeric,date,date) to authenticated;

create or replace function public.update_service_with_history(
  p_service_id uuid, p_category_id uuid, p_code text, p_name text, p_description text,
  p_billing_unit text, p_periodicity text, p_default_term_days integer,
  p_reference_price numeric, p_minimum_price numeric, p_status text,
  p_valid_from date, p_valid_until date
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_service public.services%rowtype; v_version integer; v_old_reference numeric; v_old_minimum numeric; v_old_periodicity text;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager']) then raise exception 'Permissão insuficiente.' using errcode='42501'; end if;
  if p_minimum_price > p_reference_price then raise exception 'Preço abaixo do mínimo exige permissão.' using errcode='42501'; end if;
  select * into v_service from public.services where id=p_service_id and organization_id=v_org for update;
  if not found or v_service.status='archived' then raise exception 'Serviço não encontrado.' using errcode='P0002'; end if;
  v_old_reference := v_service.reference_price; v_old_minimum := v_service.minimum_price; v_old_periodicity := v_service.periodicity;
  if p_category_id is not null and not exists(select 1 from public.service_categories where id=p_category_id and organization_id=v_org and status<>'archived') then raise exception 'Categoria inválida.' using errcode='22023'; end if;
  update public.services set category_id=p_category_id,code=upper(trim(p_code)),name=trim(p_name),description=p_description,billing_unit=trim(p_billing_unit),periodicity=p_periodicity,default_term_days=p_default_term_days,reference_price=p_reference_price,minimum_price=p_minimum_price,status=p_status,valid_from=p_valid_from,valid_until=p_valid_until,updated_by=auth.uid(),updated_at=now() where id=p_service_id and organization_id=v_org returning * into v_service;
  if p_reference_price<>v_old_reference or p_minimum_price<>v_old_minimum or p_periodicity<>v_old_periodicity then
    select coalesce(max(version),0)+1 into v_version from public.service_price_history where service_id=p_service_id and organization_id=v_org;
    insert into public.service_price_history(organization_id,service_id,reference_price,minimum_price,periodicity,version,effective_from,changed_by)
      values(v_org,p_service_id,p_reference_price,p_minimum_price,p_periodicity,v_version,coalesce(p_valid_from,current_date),auth.uid());
  end if;
  return jsonb_build_object('service',to_jsonb(v_service));
end;
$$;
revoke all on function public.update_service_with_history(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date) from public;
grant execute on function public.update_service_with_history(uuid,uuid,text,text,text,text,text,integer,numeric,numeric,text,date,date) to authenticated;
