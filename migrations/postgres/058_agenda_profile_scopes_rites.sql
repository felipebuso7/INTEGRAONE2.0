-- Agenda por perfil, escopo e ritos ISO. Não destrutiva.

alter table public.calendar_events
  add column if not exists visibility_scope text not null default 'internal',
  add column if not exists rite_type text,
  add column if not exists rite_status text not null default 'planned',
  add column if not exists completed_at timestamptz,
  add column if not exists completed_by uuid,
  add column if not exists completion_notes text,
  add column if not exists implementation_task_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='calendar_events_visibility_scope_check') then
    alter table public.calendar_events add constraint calendar_events_visibility_scope_check
      check (visibility_scope in ('internal','commercial','consulting','project','finance','audit','client','all'));
  end if;
  if not exists (select 1 from pg_constraint where conname='calendar_events_rite_status_check') then
    alter table public.calendar_events add constraint calendar_events_rite_status_check
      check (rite_status in ('planned','completed','cancelled'));
  end if;
  if not exists (select 1 from pg_constraint where conname='calendar_events_completed_by_org_fk') then
    alter table public.calendar_events add constraint calendar_events_completed_by_org_fk
      foreign key (organization_id, completed_by) references public.organization_members(organization_id, user_id) on delete restrict;
  end if;
end $$;

create index if not exists calendar_events_org_visibility_idx on public.calendar_events(organization_id, visibility_scope, starts_at);
create index if not exists calendar_events_org_rite_idx on public.calendar_events(organization_id, implementation_id, rite_status, starts_at);
create index if not exists calendar_events_org_impl_task_idx on public.calendar_events(organization_id, implementation_task_id);

create or replace function public.calendar_event_visible_to_user(
  target_org uuid,
  target_customer uuid,
  target_project uuid,
  target_responsible uuid,
  target_scope text,
  target_type text
) returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active'
      and coalesce(m.profile_key,m.role_key) in ('admin','manager','operational')
  ) or exists (
    select 1 from public.organization_profile_assignments a
    where a.organization_id=target_org and a.user_id=auth.uid() and a.status='active'
      and a.profile_code in ('organization_admin','master_admin')
  ) or exists (
    select 1 from public.customer_portal_members portal
    where portal.organization_id=target_org and portal.user_id=auth.uid() and portal.status='active'
      and portal.customer_id=target_customer and target_scope in ('client','all')
  ) or exists (
    select 1 from public.organization_members m
    where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active'
      and coalesce(m.profile_key,m.role_key)='commercial'
      and (target_responsible=auth.uid() or target_scope in ('commercial','all'))
  ) or exists (
    select 1 from public.organization_members m
    where m.organization_id=target_org and m.user_id=auth.uid() and m.status='active'
      and coalesce(m.profile_key,m.role_key)='finance'
      and target_scope='finance'
  ) or public.has_profile_scope(target_org,target_customer,target_project,null)
     and target_scope in ('consulting','project','audit','client','all');
$$;

alter function public.calendar_event_visible_to_user(uuid,uuid,uuid,uuid,text,text) security definer;
revoke all on function public.calendar_event_visible_to_user(uuid,uuid,uuid,uuid,text,text) from public;
grant execute on function public.calendar_event_visible_to_user(uuid,uuid,uuid,uuid,text,text) to authenticated;

drop policy if exists calendar_events_read_scoped on public.calendar_events;
create policy calendar_events_read_scoped on public.calendar_events for select to authenticated using (
  organization_id=public.active_org_id()
  and public.calendar_event_visible_to_user(organization_id,client_id,project_id,responsible_user_id,visibility_scope,event_type)
);

drop policy if exists calendar_event_participants_read_scoped on public.calendar_event_participants;
create policy calendar_event_participants_read_scoped on public.calendar_event_participants for select to authenticated using (
  organization_id=public.active_org_id() and exists (
    select 1 from public.calendar_events e where e.id=event_id and e.organization_id=calendar_event_participants.organization_id
      and public.calendar_event_visible_to_user(e.organization_id,e.client_id,e.project_id,e.responsible_user_id,e.visibility_scope,e.event_type)
  )
);

drop policy if exists calendar_event_occurrences_read_scoped on public.calendar_event_occurrences;
create policy calendar_event_occurrences_read_scoped on public.calendar_event_occurrences for select to authenticated using (
  organization_id=public.active_org_id() and exists (
    select 1 from public.calendar_events e where e.id=event_id and e.organization_id=calendar_event_occurrences.organization_id
      and public.calendar_event_visible_to_user(e.organization_id,e.client_id,e.project_id,e.responsible_user_id,e.visibility_scope,e.event_type)
  )
);

drop policy if exists calendar_event_history_read_scoped on public.calendar_event_history;
create policy calendar_event_history_read_scoped on public.calendar_event_history for select to authenticated using (
  organization_id=public.active_org_id() and exists (
    select 1 from public.calendar_events e where e.id=event_id and e.organization_id=calendar_event_history.organization_id
      and public.calendar_event_visible_to_user(e.organization_id,e.client_id,e.project_id,e.responsible_user_id,e.visibility_scope,e.event_type)
  )
);

do $$ declare t text; begin
  foreach t in array array['calendar_events','calendar_event_participants','calendar_event_occurrences','calendar_event_history'] loop
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational'',''project_manager''])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational'',''project_manager'']))', t, t);
  end loop;
end $$;
