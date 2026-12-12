alter table public.organization_members add column if not exists profile_key text not null default 'operational';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='organization_members_profile_key_check') then
    alter table public.organization_members add constraint organization_members_profile_key_check check (profile_key in ('admin','manager','commercial','operational','viewer'));
  end if;
end $$;
update public.organization_members set profile_key=role_key where profile_key='operational' and role_key <> 'operational';

create or replace function public.has_org_role(target_org uuid, allowed_roles text[]) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.organization_members m where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active' and coalesce(m.profile_key,m.role_key) = any(allowed_roles))
$$;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_profiles' and policyname='user_profiles_org_admin_read') then
    create policy user_profiles_org_admin_read on public.user_profiles for select using (exists(select 1 from public.organization_members m where m.user_id=user_profiles.user_id and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager'])));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_profiles' and policyname='user_profiles_org_admin_update') then
    create policy user_profiles_org_admin_update on public.user_profiles for update using (exists(select 1 from public.organization_members m where m.user_id=user_profiles.user_id and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager']))) with check (status in ('active','inactive'));
create policy user_profiles_org_admin_insert on public.user_profiles for insert with check (exists(select 1 from public.organization_members m where m.user_id=user_profiles.user_id and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager'])));
  end if;
end $$;

create or replace function public.lookup_user_by_email(target_email text)
returns table(user_id uuid, email text, display_name text)
language sql stable security definer set search_path = public, auth, pg_temp as $$
  select u.id, u.email::text, coalesce(p.display_name, u.email::text)
  from auth.users u left join public.user_profiles p on p.user_id=u.id
  where lower(u.email)=lower(trim(target_email))
    and exists(select 1 from public.user_active_organizations ao join public.organization_members m on m.organization_id=ao.organization_id where ao.user_id=auth.uid() and m.user_id=auth.uid() and m.status='active' and public.has_org_role(m.organization_id,array['admin','manager']))
  limit 1
$$;
revoke all on function public.lookup_user_by_email(text) from public;
grant execute on function public.lookup_user_by_email(text) to authenticated;
