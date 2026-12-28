-- Portal requests are proposals for central review. They never grant membership.
create table public.customer_access_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_environments(customer_id),
  requester_id uuid not null references auth.users(id),
  candidate_email text not null,
  kind text not null check (kind in ('access','responsible')),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz
);
create unique index customer_access_requests_pending_idx
  on public.customer_access_requests(customer_id,candidate_email,kind) where status='pending';
alter table public.customer_access_requests enable row level security;
revoke all on public.customer_access_requests from public,anon,authenticated;
grant select on public.customer_access_requests to authenticated;
create policy customer_access_requests_read on public.customer_access_requests for select to authenticated using (
  requester_id=auth.uid() or exists(select 1 from public.customer_environments e where e.customer_id=customer_access_requests.customer_id
    and e.organization_id=public.active_org_id() and public.has_org_role(e.organization_id,array['admin','manager']))
);

create function public.request_customer_access(p_member uuid,p_email text,p_kind text) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare m public.customer_portal_members%rowtype; email text:=lower(trim(p_email)); result uuid;
begin
  if auth.uid() is null then raise insufficient_privilege;end if;
  select * into m from public.customer_portal_members where id=p_member and user_id=auth.uid() and status='active' and role_key='manager';
  if not found or not exists(select 1 from public.customer_environments where customer_id=m.customer_id and organization_id=m.organization_id) then
    raise insufficient_privilege;
  end if;
  if email is null or length(email)>254 or email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or p_kind is null or p_kind not in ('access','responsible') then
    raise invalid_parameter_value using message='Informe um tipo e e-mail válidos.';
  end if;
  insert into public.customer_access_requests(customer_id,requester_id,candidate_email,kind)
    values(m.customer_id,auth.uid(),email,p_kind)
    on conflict(customer_id,candidate_email,kind) where status='pending' do nothing returning id into result;
  if result is null then
    select id into result from public.customer_access_requests where customer_id=m.customer_id and candidate_email=email and kind=p_kind and status='pending';
    return result;
  end if;
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),m.organization_id,'customer_access_requested',jsonb_build_object('request_id',result,'customer_id',m.customer_id,'kind',p_kind));
  return result;
end $$;
revoke all on function public.request_customer_access(uuid,text,text) from public,anon;
grant execute on function public.request_customer_access(uuid,text,text) to authenticated;

create function public.review_customer_access(p_request uuid,p_status text) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); result uuid;
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege;end if;
  if p_status is null or p_status not in ('accepted','rejected') then raise invalid_parameter_value;end if;
  update public.customer_access_requests r set status=p_status,reviewed_by=auth.uid(),reviewed_at=now()
  from public.customer_environments e where r.id=p_request and r.customer_id=e.customer_id
    and e.organization_id=org and r.status='pending' returning r.id into result;
  if result is null then raise no_data_found;end if;
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),org,'customer_access_reviewed',jsonb_build_object('request_id',result,'status',p_status));
  return result;
end $$;
revoke all on function public.review_customer_access(uuid,text) from public,anon;
grant execute on function public.review_customer_access(uuid,text) to authenticated;
