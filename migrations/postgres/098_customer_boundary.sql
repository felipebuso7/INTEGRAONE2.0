-- 014, 024, 079, 097. Never infer an arbitrary client from unordered memberships.
create or replace function public.portal_member_for_org(p_org uuid)
returns uuid language sql stable security definer set search_path=pg_catalog,public,pg_temp as $$
  select (array_agg(m.id))[1] from public.customer_portal_members m
  join public.organizations o on o.id=m.organization_id and o.status='active'
  join public.customers c on c.id=m.customer_id and c.organization_id=m.organization_id and c.status='active'
  where m.user_id=auth.uid() and m.status='active'
    and not exists (select 1 from public.user_profiles u where u.user_id=auth.uid() and u.status='inactive')
  having count(*)=1 and bool_and(m.organization_id=p_org)
$$;

create or replace function public.portal_has_project(p_org uuid,p_project uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public,pg_temp as $$
  select exists(
    select 1 from public.customer_portal_project_access a
    join public.customer_portal_members m on m.id=a.portal_member_id and m.organization_id=a.organization_id
    join public.projects p on p.id=a.project_id and p.organization_id=a.organization_id and p.client_id=m.customer_id
    where a.organization_id=p_org and a.project_id=p_project and m.id=public.portal_member_for_org(p_org)
  )
$$;
create or replace function public.integral_client_scope(org uuid, customer uuid, project uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public,pg_temp as $$
  select case when public.is_org_member(org) then coalesce(org=public.active_org_id(),false)
  else exists(
    select 1 from public.customer_portal_members m
    where m.id=public.portal_member_for_org(org)
    and (customer is null or m.customer_id=customer)
    and case when project is null then customer is not null else public.portal_has_project(org,project) end
  ) end
$$;
revoke all on function public.integral_client_scope(uuid,uuid,uuid) from public;
grant execute on function public.integral_client_scope(uuid,uuid,uuid) to authenticated;

create index if not exists portal_active_user_org_idx on public.customer_portal_members(user_id,organization_id) where status='active';
create index if not exists portal_access_project_org_idx on public.customer_portal_project_access(project_id,organization_id);

do $$
declare r record;
begin
  for r in select * from (values
    ('projects','client_id','id'),('project_tasks','null','project_id'),
    ('documents','customer_id','project_id'),('calendar_events','client_id','project_id'),
    ('measurement_competencies','customer_id','project_id'),
    ('professional_allocations','customer_id','null'),('implementations','customer_id','null')
  ) as bounds(t,c,p) loop
    if to_regclass('public.'||r.t) is not null and not exists(
      select 1 from pg_policies where schemaname='public' and tablename=r.t and policyname='integral_customer_boundary'
    ) then
      execute format('alter table public.%I enable row level security',r.t);
      execute format('create policy integral_customer_boundary on public.%I as restrictive for all to authenticated
        using (public.integral_client_scope(organization_id,%s,%s))
        with check (public.integral_client_scope(organization_id,%s,%s))',r.t,r.c,r.p,r.c,r.p);
    end if;
  end loop;
end $$;

-- The legacy Storage read policies also allow any portal member of the prefix.
-- Restrict that alternative to the published document of the selected customer.
do $$ begin
 if to_regclass('storage.objects') is not null and to_regclass('public.document_versions') is not null
 and not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='integral_private_read_boundary') then
 create policy integral_private_read_boundary on storage.objects as restrictive for select to authenticated using (
   bucket_id <> 'integralone-documents' or
   (split_part(name,'/',1)=public.active_org_id()::text and public.is_org_member(public.active_org_id()))
   or exists (
     select 1 from public.document_versions v join public.documents d
       on d.id=v.document_id and d.organization_id=v.organization_id
     join public.customer_portal_members m on m.id=public.portal_member_for_org(d.organization_id)
       and m.organization_id=d.organization_id and m.customer_id=d.customer_id
     where v.storage_path=objects.name and v.organization_id::text=split_part(objects.name,'/',1)
       and not public.is_org_member(d.organization_id) and d.client_visible and d.status<>'archived'
       and public.integral_client_scope(d.organization_id,d.customer_id,d.project_id)
   )
 );
 end if;
end $$;
