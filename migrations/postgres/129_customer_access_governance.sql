-- Gestão de acesso por escopo. O papel global não concede acesso automático
-- a dados de clientes nem substitui participação ativa na organização.
create table public.gi_platform_admins (
  user_id uuid primary key references auth.users(id),
  organization_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key(organization_id,user_id) references public.organization_members(organization_id,user_id)
);
alter table public.gi_platform_admins enable row level security;
revoke all on public.gi_platform_admins from public,anon,authenticated;

-- A concessão só ocorre se a identidade confirmada e seu vínculo administrativo
-- existente forem inequívocos. Uma instalação de QA pode não ter essa identidade.
insert into public.gi_platform_admins(user_id,organization_id)
select u.id,m.organization_id
from auth.users u
join public.gi_catalog_editors e on e.user_id=u.id
join public.organization_members m on m.organization_id=e.organization_id and m.user_id=e.user_id
join public.organizations o on o.id=m.organization_id
where lower(u.email)='felipe.buso@servicia.com.br' and u.email_confirmed_at is not null
  and m.status='active' and m.role_key='admin' and coalesce(m.profile_key,m.role_key)='admin'
  and o.status='active' and o.name='G Integral'
  and (select count(*) from auth.users where lower(email)='felipe.buso@servicia.com.br')=1
  and not exists(select 1 from public.user_profiles where user_id=u.id and status='inactive')
  and not exists(select 1 from public.customer_environments where environment_id=o.id);
insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
select user_id,organization_id,'platform_administrator_initialized',jsonb_build_object('user_id',user_id)
from public.gi_platform_admins;

create function public.gi_platform_admin()
returns boolean language sql stable security definer set search_path=pg_catalog,public,pg_temp as $$
select exists(select 1 from public.gi_platform_admins a
  join public.organization_members m using(organization_id,user_id)
  join auth.users u on u.id=a.user_id
  where a.user_id=auth.uid() and a.organization_id=public.active_org_id()
  and m.status='active' and m.role_key='admin' and coalesce(m.profile_key,m.role_key)='admin'
  and u.email_confirmed_at is not null and lower(u.email)='felipe.buso@servicia.com.br')
$$;
revoke all on function public.gi_platform_admin() from public,anon;
grant execute on function public.gi_platform_admin() to authenticated;

create table public.customer_access_assignments (
  request_id uuid primary key references public.customer_access_requests(id),
  membership_id uuid not null,
  environment_id uuid not null,
  assigned_by uuid not null references auth.users(id),
  assigned_at timestamptz not null default now(),
  foreign key(membership_id,environment_id) references public.customer_portal_members(id,organization_id)
);
alter table public.customer_access_assignments enable row level security;
revoke all on public.customer_access_assignments from public,anon,authenticated;

create function public.assign_requested_customer_access(p_request uuid,p_role text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  org uuid:=public.active_org_id(); actor uuid:=auth.uid();
  req public.customer_access_requests%rowtype; env public.customer_environments%rowtype;
  target uuid; local_customer uuid; membership uuid;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin']) then raise insufficient_privilege; end if;
  if p_role is null or p_role not in ('manager','operational','viewer') then raise invalid_parameter_value; end if;
  select r.* into strict req from public.customer_access_requests r join public.customer_environments e on e.customer_id=r.customer_id
    where r.id=p_request and e.organization_id=org and r.status='accepted' for update of r;
  select * into strict env from public.customer_environments where customer_id=req.customer_id and organization_id=org;
  select id into target from auth.users where lower(email)=req.candidate_email and email_confirmed_at is not null;
  if not found then raise check_violation using message='Convide a pessoa no Supabase Auth e aguarde a confirmação do e-mail antes de atribuir o acesso.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(target::text,129));
  local_customer:=public.get_operational_customer(env.environment_id,actor);
  if exists(select 1 from public.organization_members where organization_id=env.environment_id and user_id=target and status='active') then
    raise check_violation using message='A pessoa já possui acesso interno a este ambiente.';
  end if;
  if exists(select 1 from public.customer_portal_members where user_id=target and status='active'
    and (organization_id,customer_id) is distinct from (env.environment_id,local_customer)) then
    raise check_violation using message='A pessoa já possui um vínculo ativo com outro cliente no Portal.';
  end if;
  insert into public.customer_portal_members(organization_id,customer_id,user_id,role_key,created_by,updated_by)
  values(env.environment_id,local_customer,target,p_role,actor,actor)
  on conflict(organization_id,customer_id,user_id) do update set role_key=excluded.role_key,status='active',updated_by=excluded.updated_by,updated_at=now()
  returning id into membership;
  insert into public.customer_access_assignments(request_id,membership_id,environment_id,assigned_by)
  values(req.id,membership,env.environment_id,actor)
  on conflict(request_id) do update set membership_id=excluded.membership_id,assigned_by=excluded.assigned_by,assigned_at=now();
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
  values(actor,org,'customer_access_assigned',jsonb_build_object('request_id',req.id,'role',p_role,'environment_id',env.environment_id));
  return membership;
end $$;
revoke all on function public.assign_requested_customer_access(uuid,text) from public,anon;
grant execute on function public.assign_requested_customer_access(uuid,text) to authenticated;

-- Aceita solicitações originadas tanto no vínculo legado quanto no cliente operacional.
create or replace function public.request_customer_access(p_member uuid,p_email text,p_kind text) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare m public.customer_portal_members%rowtype; email text:=lower(trim(p_email)); result uuid; central_customer uuid; central_org uuid;
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  select * into m from public.customer_portal_members where id=p_member and user_id=auth.uid() and status='active'
    and role_key='manager' and id=public.portal_member_for_org(organization_id);
  if not found then raise insufficient_privilege; end if;
  select e.customer_id,e.organization_id into central_customer,central_org from public.customer_environments e
  left join public.customer_operational_accounts o on o.environment_id=e.environment_id
  where (e.customer_id,e.organization_id)=(m.customer_id,m.organization_id)
     or (o.operational_customer_id,e.environment_id)=(m.customer_id,m.organization_id);
  if not found then raise insufficient_privilege; end if;
  if email is null or length(email)>254 or email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      or p_kind is null or p_kind not in ('access','responsible') then raise invalid_parameter_value; end if;
  insert into public.customer_access_requests(customer_id,requester_id,candidate_email,kind)
  values(central_customer,auth.uid(),email,p_kind)
  on conflict(customer_id,candidate_email,kind) where status='pending' do nothing returning id into result;
  if result is null then
    select id into result from public.customer_access_requests where customer_id=central_customer
      and candidate_email=email and kind=p_kind and status='pending';
    return result;
  end if;
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
  values(auth.uid(),central_org,'customer_access_requested',jsonb_build_object('request_id',result,'customer_id',central_customer,'kind',p_kind));
  return result;
end $$;

create function public.portal_dedicated_services(p_org uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare member_id uuid:=public.portal_member_for_org(p_org); customer uuid; result jsonb;
begin
  if member_id is null or public.is_org_member(p_org) then raise insufficient_privilege; end if;
  select customer_id into strict customer from public.customer_portal_members where id=member_id;
  select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'name',e.service_name,'status',coalesce(i.status,e.status),
    'progress',coalesce(i.progress,e.progress),'implementationId',i.id) order by e.created_at desc),'[]')
  into result from public.service_execution_instances e
  join public.contracted_service_activations a on a.id=e.activation_id
  join public.contracts c on c.id=a.contract_id and c.organization_id=a.organization_id
  left join public.implementations i on i.activation_id=e.activation_id
  where e.organization_id=p_org and e.customer_id=customer and e.activation_id is not null and e.status<>'archived';
  return result;
end $$;
revoke all on function public.portal_dedicated_services(uuid) from public,anon;
grant execute on function public.portal_dedicated_services(uuid) to authenticated;
create function public.customer_access_invitation_target(p_request uuid)
returns text language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); recipient text;
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin']) then raise insufficient_privilege; end if;
  select r.candidate_email into strict recipient from public.customer_access_requests r
  join public.customer_environments e on e.customer_id=r.customer_id
  where r.id=p_request and e.organization_id=org and r.status='accepted';
  if exists(select 1 from auth.users where lower(email)=recipient and email_confirmed_at is not null) then return null; end if;
  return recipient;
end $$;
revoke all on function public.customer_access_invitation_target(uuid) from public,anon;
grant execute on function public.customer_access_invitation_target(uuid) to authenticated;
