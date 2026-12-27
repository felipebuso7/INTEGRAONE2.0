-- The internal journal is visible only through a scoped, read-only RPC.
-- Preserve any existing insert grant used by legacy event producers.
revoke select, update, delete on public.audit_events from public, anon, authenticated;
create or replace function public.read_security_audit(filters jsonb default '{}'::jsonb)
returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp
as $$
declare org uuid:=public.active_org_id();
declare page integer:=greatest(1,least(100000,coalesce((filters->>'page')::integer,1)));
declare result jsonb;
begin
  if auth.uid() is null or org is null or not public.is_org_member(org)
     or not public.has_org_role(org,array['admin','manager','auditor']) then
    raise insufficient_privilege;
  end if;

  with source as (
    select a.id,a.created_at,a.event_type,
      coalesce(p.display_name,case when a.actor_user_id is null then 'Sistema' else 'Usuário sem nome registrado' end) actor,
      coalesce(a.metadata_json->>'actor_role','Não registrado') role,
      case
        when a.event_type='active_organization_changed' then 'Troca de empresa'
        when a.event_type ~ '^(login|auth|password)_' then 'Autenticação'
        when a.event_type ~ '^session_' then 'Sessão'
        when a.event_type ~ '^(access_denied|security)_' or a.event_type='access_denied' then 'Segurança'
        when a.event_type ~ '^(member_role|role|permission)_' then 'Permissões'
        when a.event_type ~ '^(user|member)_' then 'Usuários'
        when a.event_type ~ '^(document|ged)_' then 'Documentos'
        when a.event_type ~ '^(implementation|iso)_' then 'Implantação ISO'
        when a.event_type ~ '^(standard|norm)_' then 'Normas'
        when a.event_type ~ '^(agenda|calendar|rite)_' then 'Agenda'
        when a.event_type ~ '^contract_' then 'Contratos'
        when a.event_type ~ '^(billing|measurement|invoice)_' then 'Financeiro'
        when a.event_type ~ '^(access|view)_' then 'Acesso'
        else 'Administração'
      end category,
      coalesce(a.metadata_json->>'resource_type','Não registrado') resource,
      coalesce(a.metadata_json->>'origin','Não registrada') origin,
      case when a.event_type ~ '(denied|failed|rejected)$' then 'Falha'
        when a.event_type ~ '(succeeded|created|updated|approved|changed|revoked|added|published)$' then 'Concluído'
        else 'Registrado' end outcome,
      case when a.metadata_json->>'severity'='critical' then 'Crítica'
        when a.event_type ~ '(denied|failed)$' then 'Atenção' else 'Informativa' end severity,
      case when public.has_org_role(org,array['admin']) then
        jsonb_strip_nulls(jsonb_build_object('id',a.id,'tipo',a.event_type,'ator',a.actor_user_id,'alvo',a.target_user_id))
      end technical
    from public.audit_events a
    left join public.user_profiles p on p.user_id=a.actor_user_id
      and exists(select 1 from public.organization_members m where m.organization_id=org and m.user_id=p.user_id)
    where a.organization_id=org
     and (nullif(filters->>'from','') is null or a.created_at >= nullif(filters->>'from','')::date::timestamp at time zone 'America/Sao_Paulo')
     and (nullif(filters->>'to','') is null or a.created_at < (nullif(filters->>'to','')::date+1)::timestamp at time zone 'America/Sao_Paulo')
  ), filtered as materialized (
    select * from source s
    where (nullif(filters->>'event','') is null or s.event_type=filters->>'event')
      and (nullif(filters->>'category','') is null or s.category=filters->>'category')
      and (nullif(filters->>'severity','') is null or s.severity=filters->>'severity')
      and (nullif(filters->>'resource','') is null or s.resource=filters->>'resource')
      and (nullif(filters->>'outcome','') is null or s.outcome=filters->>'outcome')
      and (nullif(filters->>'origin','') is null or s.origin=filters->>'origin')
      and (nullif(filters->>'role','') is null or s.role=filters->>'role')
      and (nullif(filters->>'user','') is null or strpos(lower(s.actor),lower(filters->>'user'))>0)
      and (nullif(filters->>'search','') is null or strpos(lower(concat_ws(' ',replace(s.event_type,'_',' '),s.actor,s.category,s.resource,s.outcome)),lower(filters->>'search'))>0)
  ), rows as (
    select * from filtered order by
      case when filters->>'order'='asc' then created_at end asc,
      created_at desc,id desc
    limit 25 offset (page-1)*25
  )
  select jsonb_build_object(
    'events',(select coalesce(jsonb_agg(to_jsonb(rows) order by
      case when filters->>'order'='asc' then created_at end asc,created_at desc,id desc),'[]') from rows),
    'page',page,'pageSize',25,'total',count(*),
    'summary',jsonb_build_object('accesses',count(*) filter(where event_type='login_succeeded' or category='Acesso'),
      'failures',count(*) filter(where category='Autenticação' and outcome='Falha'),
      'administrative',count(*) filter(where category in ('Administração','Usuários','Permissões')),
      'critical',count(*) filter(where severity='Crítica'))
  ) into result from filtered;
  return result;
end $$;
revoke all on function public.read_security_audit(jsonb) from public,anon;
grant execute on function public.read_security_audit(jsonb) to authenticated;


-- Keep the existing project timeline with a separate, narrowly scoped projection.
create function public.read_project_audit(project_ref uuid)
returns table(id uuid,event_type text,metadata_json jsonb,created_at timestamptz)
language sql stable security definer set search_path=pg_catalog,public,pg_temp
as $$
  select a.id,a.event_type,
    jsonb_strip_nulls(jsonb_build_object('project_id',project_ref,'task_id',a.metadata_json->'task_id',
      'previous_status',a.metadata_json->'previous_status','status',a.metadata_json->'status')),a.created_at
  from public.audit_events a
  where auth.uid() is not null and a.organization_id=public.active_org_id()
    and public.is_org_member(a.organization_id)
    and a.metadata_json->>'project_id'=project_ref::text
    and exists(select 1 from public.projects p where p.id=project_ref and p.organization_id=a.organization_id
      and public.integral_client_scope(p.organization_id,p.client_id,p.id)
      and (public.has_org_role(p.organization_id,array['admin','manager','operational'])
        or public.has_profile_scope(p.organization_id,p.client_id,p.id,null)))
  order by a.created_at desc limit 100
$$;
revoke all on function public.read_project_audit(uuid) from public,anon;
grant execute on function public.read_project_audit(uuid) to authenticated;
