-- Requires 001 and 079. No backfill or changes to previous memberships.
create or replace function public.active_org_id()
returns uuid language sql stable security definer set search_path = pg_catalog, public, pg_temp as $$
  with context as (
    select auth.uid() as uid,
      nullif(current_setting('request.headers',true),'')::jsonb->>'x-integral-tenant-session' as sid
  ), picked as (
    select c.uid, case when c.sid is null or s.session_id is null then d.organization_id
      when s.status='active' and s.deactivated_at is null then s.organization_id end as org
    from context c
    left join public.user_active_organization_sessions s on s.session_id=c.sid::uuid and s.user_id=c.uid
    left join public.user_active_organizations d on d.user_id=c.uid
  )
  select o.id from picked p
  join public.organizations o on o.id=p.org and o.status='active'
  join public.organization_members m on m.organization_id=o.id and m.user_id=p.uid and m.status='active'
  where not exists (select 1 from public.user_profiles u where u.user_id=p.uid and u.status='inactive')
$$;
revoke all on function public.active_org_id() from public;
grant execute on function public.active_org_id() to authenticated;

create or replace function public.switch_integral_tenant(target uuid, expected uuid)
returns uuid language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  actor uuid := auth.uid();
  sid uuid := (nullif(current_setting('request.headers',true),'')::jsonb->>'x-integral-tenant-session')::uuid;
begin
  if actor is null or sid is null or target is null then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 0));
  if public.active_org_id() is distinct from expected then
    raise exception 'tenant_context_changed' using errcode='40001';
  end if;
  perform 1 from public.organization_members m join public.organizations o on o.id=m.organization_id
    where m.user_id=actor and o.id=target and m.status='active' and o.status='active'
    for share of m,o;
  if not found or exists (select 1 from public.user_profiles where user_id=actor and status='inactive')
    then raise insufficient_privilege; end if;
  insert into public.user_active_organization_sessions(session_id,user_id,organization_id)
  values(sid,actor,target)
  on conflict(session_id) do update set organization_id=target, status='active',
    last_switched_at=now(),deactivated_at=null
    where user_active_organization_sessions.user_id=actor;
  if not found then raise insufficient_privilege; end if;
  insert into public.user_active_organizations(user_id,organization_id) values(actor,target)
    on conflict(user_id) do update set organization_id=target,updated_at=now();
  if expected is distinct from target then
    insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(actor,target,'active_organization_changed',jsonb_build_object('previous',expected,'organization_id',target));
  end if;
  return target;
end $$;
revoke all on function public.switch_integral_tenant(uuid,uuid) from public;
grant execute on function public.switch_integral_tenant(uuid,uuid) to authenticated;
revoke insert,update,delete on public.user_active_organization_sessions from authenticated,anon,public;
grant select on public.user_active_organization_sessions to authenticated;

-- Restrictive policies compose with historical permissive policies (including FOR ALL).
-- Only internal relations here. Client-facing tables have a distinct boundary in 098.
do $$
declare t text;
begin
  foreach t in array array['leads','lead_activities','lead_transfers','customers','customer_contacts',
    'contracts','contract_items','contract_change_history','services','service_categories','service_price_history',
    'service_operations','service_execution_instances','service_execution_instance_items',
    'service_execution_instance_history','teams','team_members','trainings','training_participants',
    'standard_versions','standard_phases','standard_items','standard_requirements',
    'standard_clauses','standard_expected_documents','standard_template_tasks'] loop
    if exists(select 1 from information_schema.columns where table_schema='public' and table_name=t and column_name='organization_id')
      and not exists(select 1 from pg_policies where schemaname='public' and tablename=t and policyname='integral_internal_boundary') then
      execute format('alter table public.%I enable row level security',t);
      execute format('create policy integral_internal_boundary on public.%I as restrictive for all to authenticated
        using (organization_id=(select public.active_org_id())) with check (organization_id=(select public.active_org_id()))',t);
    end if;
  end loop;
end $$;

-- Published global headers are shared. Never expose inactive global drafts to other tenants.
do $$ begin
 if to_regclass('public.standards') is not null and not exists(
 select 1 from pg_policies where schemaname='public' and tablename='standards' and policyname='integral_internal_boundary') then
 create policy integral_internal_boundary on public.standards as restrictive for all to authenticated
 using (organization_id=public.active_org_id() or (scope='global' and organization_id is null and status='active'))
 with check(organization_id=public.active_org_id() and scope='tenant');
 end if;
end $$;
