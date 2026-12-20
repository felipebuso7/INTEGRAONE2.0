-- Exclusão lógica. Mantém o histórico e a chave da norma para auditoria.
alter table public.standards add column if not exists deleted_at timestamptz;
create or replace function public.remove_unused_standard(p_standard uuid) returns uuid
language plpgsql security definer set search_path=pg_catalog, public, pg_temp as $$
declare
  org uuid := public.active_org_id();
  actor uuid := auth.uid();
  model public.standards%rowtype;
  ref record;
  linked boolean;
begin
  if org is null or actor is null or not exists(
    select 1 from public.organization_members where organization_id=org and user_id=actor
      and status='active' and coalesce(profile_key,role_key)='admin'
  ) then raise insufficient_privilege; end if;
  select * into model from public.standards where id=p_standard and organization_id=org and scope='tenant'
    and status<>'archived' and deleted_at is null for update;
  if not found then raise no_data_found; end if;
  -- Fases automáticas sem cláusulas são parte do modelo, não vínculos externos.
  for ref in select table_name,column_name from information_schema.columns
    where table_schema='public' and column_name in ('standard_id','source_standard_id')
    and table_name not in ('standard_change_history','standard_phases')
  loop
    execute format('select exists(select 1 from public.%I where %I=$1)',ref.table_name,ref.column_name)
      into linked using model.id;
    if linked then raise foreign_key_violation; end if;
  end loop;
  if exists(select 1 from public.standard_phases where standard_id=model.id
    and (code is null or code not in ('KICKOFF','PLANEJAMENTO','IMPLANTACAO','KIT_AUDITORIA','AUDITORIA')))
  then raise foreign_key_violation; end if;
  update public.standards set status='archived',archived_at=now(),deleted_at=now(),updated_by=actor,updated_at=now()
    where id=model.id;
  insert into public.standard_change_history(standard_id,organization_id,entity_type,entity_id,action,version,changed_by,snapshot)
    values(model.id,org,'standard',model.id,'archived',model.version,actor,jsonb_build_object('operation','logical_delete','code',model.code));
  return model.id;
end;
$$;
revoke all on function public.remove_unused_standard(uuid) from public;
grant execute on function public.remove_unused_standard(uuid) to authenticated;

-- Publicação atômica. A estrutura vem das tabelas do tenant, nunca do navegador.
create or replace function public.publish_standard_model(p_model uuid,p_version uuid)
returns public.standard_versions language plpgsql security definer
set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid:=public.active_org_id();
  model public.standards%rowtype;
  ver public.standard_versions%rowtype;
  tree jsonb;
begin
  if org is null or auth.uid() is null or not exists(
    select 1 from public.organization_members where organization_id=org and user_id=auth.uid()
      and status='active' and coalesce(profile_key,role_key)='admin'
  ) then raise insufficient_privilege; end if;
  select * into strict model from public.standards where organization_id=org and id=p_model
    and scope='tenant' and status='active' for update;
  select * into strict ver from public.standard_versions where organization_id=org and standard_id=p_model
    and id=p_version and status='draft' for update;
  select jsonb_agg(to_jsonb(p)||jsonb_build_object('clauses',coalesce((
    select jsonb_agg(to_jsonb(c)||jsonb_build_object('requirements',coalesce((
      select jsonb_agg(to_jsonb(r)||jsonb_build_object('items',coalesce((
        select jsonb_agg(to_jsonb(i)||jsonb_build_object(
          'documents',coalesce((select jsonb_agg(to_jsonb(d) order by d.sort_order) from public.standard_expected_documents d where d.item_id=i.id and d.standard_id=p_model and d.organization_id=org and d.status='active'),'[]'),
          'tasks',coalesce((select jsonb_agg(to_jsonb(t) order by t.sort_order) from public.standard_template_tasks t where t.item_id=i.id and t.standard_id=p_model and t.organization_id=org and t.status='active'),'[]')
        ) order by i.sort_order) from public.standard_items i where i.requirement_id=r.id and i.standard_id=p_model and i.organization_id=org and i.status='active'
      ),'[]')) order by r.sort_order) from public.standard_requirements r where r.clause_id=c.id and r.standard_id=p_model and r.organization_id=org and r.status='active'
    ),'[]')) order by c.sort_order) from public.standard_clauses c where c.phase_id=p.id and c.standard_id=p_model and c.organization_id=org and c.status='active'
  ),'[]')) order by p.sort_order) into tree from public.standard_phases p where p.standard_id=p_model and p.organization_id=org and p.status='active';
  if tree is null or not jsonb_path_exists(tree,'$[*].clauses[*].requirements[*].items[*]')
    or jsonb_path_exists(tree,'$[*].clauses[*].requirements[*] ? (@.items.size() == 0)')
    or (model.code='ISO-IEC-20000-1' and (select count(distinct x->>'code') from jsonb_array_elements(tree) x
      where x->>'code' in ('KICKOFF','PLANEJAMENTO','IMPLANTACAO','KIT_PRE_AUDITORIA','KIT_AUDITORIA','AUDITORIA')
      and jsonb_path_exists(x,'$.clauses[*].requirements[*].items[*]'))<>6)
  then raise check_violation; end if;
  update public.standard_versions set status='superseded' where standard_id=p_model and organization_id=org and status='active';
  update public.standard_versions set status='active',snapshot=to_jsonb(model)||jsonb_build_object('version',ver.version,'phases',tree)
    where id=p_version returning * into ver;
  update public.standards set version=ver.version,updated_by=auth.uid(),updated_at=now() where id=p_model;
  insert into public.standard_change_history(standard_id,organization_id,entity_type,entity_id,action,version,changed_by,snapshot)
    values(p_model,org,'standard_version',p_version,'updated',ver.version,auth.uid(),ver.snapshot);
  return ver;
end;
$$;
revoke all on function public.publish_standard_model(uuid,uuid) from public;
grant execute on function public.publish_standard_model(uuid,uuid) to authenticated;
