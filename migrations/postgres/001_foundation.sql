create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
  status text not null default 'active' check (status in ('active','inactive')),
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_key text not null check (role_key in ('admin','manager','operational','viewer')),
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);
create table if not exists public.user_active_organizations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(), actor_user_id uuid references auth.users(id), organization_id uuid references public.organizations(id),
  event_type text not null, target_user_id uuid references auth.users(id), metadata_json jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create index if not exists organization_members_user_idx on public.organization_members(user_id);
create index if not exists audit_events_org_time_idx on public.audit_events(organization_id,created_at);

create or replace function public.active_org_id() returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select organization_id from public.user_active_organizations where user_id = auth.uid()
$$;
create or replace function public.is_org_member(target_org uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.organization_members m where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active')
$$;
create or replace function public.has_org_role(target_org uuid, allowed_roles text[]) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.organization_members m where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active' and m.role_key = any(allowed_roles))
$$;
create or replace function public.is_org_creator(target_org uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.organizations where id=target_org and created_by=auth.uid())
$$;
revoke all on function public.is_org_creator(uuid) from public;
grant execute on function public.is_org_creator(uuid) to authenticated;

alter table public.user_profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.user_active_organizations enable row level security;
alter table public.audit_events enable row level security;

create policy user_profiles_self on public.user_profiles for select using (user_id=auth.uid());
create policy organizations_member_read on public.organizations for select using (public.is_org_member(id));
create policy organizations_authenticated_insert on public.organizations for insert with check (created_by=auth.uid());
create policy organizations_admin_update on public.organizations for update using (public.has_org_role(id,array['admin'])) with check (public.has_org_role(id,array['admin']));
create policy members_member_read on public.organization_members for select using (public.is_org_member(organization_id));
create policy members_admin_insert on public.organization_members for insert with check ((public.has_org_role(organization_id,array['admin','manager']) and public.is_org_member(organization_id)) or exists(select 1 from public.organizations o where o.id=organization_id and o.created_by=auth.uid()));
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organization_members' and policyname='members_creator_insert') then
    create policy members_creator_insert on public.organization_members for insert with check (public.is_org_creator(organization_id));
  end if;
end $$;
create policy members_admin_update on public.organization_members for update using (public.has_org_role(organization_id,array['admin','manager'])) with check (public.has_org_role(organization_id,array['admin','manager']) and organization_id=public.active_org_id());
create policy active_org_self on public.user_active_organizations for all using (user_id=auth.uid()) with check (user_id=auth.uid() and public.is_org_member(organization_id));
create policy audit_member_read on public.audit_events for select using (public.is_org_member(organization_id));
create policy audit_insert_authenticated on public.audit_events for insert with check (actor_user_id=auth.uid() and (organization_id is null or public.is_org_member(organization_id)));
