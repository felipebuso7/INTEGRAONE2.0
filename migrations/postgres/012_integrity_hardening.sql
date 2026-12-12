-- Incremental, non-destructive integrity hardening.
-- NOT VALID preserves existing rows while enforcing the relationship for new writes;
-- existing violations must be reported and remediated before VALIDATE CONSTRAINT.

create or replace function public.active_org_id()
returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select organization_id
  from public.user_active_organizations
  where user_id = auth.uid()
$$;

create or replace function public.is_org_member(target_org uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists(
    select 1
    from public.organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
      and m.status = 'active'
  )
$$;

create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists(
    select 1
    from public.organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and coalesce(m.profile_key, m.role_key) = any(allowed_roles)
  )
$$;

revoke all on function public.active_org_id() from public;
revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.has_org_role(uuid, text[]) from public;
grant execute on function public.active_org_id() to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_assignee_same_org') then
    alter table public.leads
      add constraint leads_assignee_same_org
      foreign key (organization_id, assigned_to)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'lead_activities_responsible_same_org') then
    alter table public.lead_activities
      add constraint lead_activities_responsible_same_org
      foreign key (organization_id, responsible_user_id)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'lead_transfers_target_same_org') then
    alter table public.lead_transfers
      add constraint lead_transfers_target_same_org
      foreign key (organization_id, target_user_id)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'lead_transfers_moved_by_same_org') then
    alter table public.lead_transfers
      add constraint lead_transfers_moved_by_same_org
      foreign key (organization_id, moved_by)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'customers_responsible_same_org') then
    alter table public.customers
      add constraint customers_responsible_same_org
      foreign key (organization_id, responsible_user_id)
      references public.organization_members (organization_id, user_id)
      not valid;
  end if;
end $$;
