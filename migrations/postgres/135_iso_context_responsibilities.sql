-- Context assignment records responsibilities; they never grant account access.
create table public.iso_context_responsibilities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  implementation_id uuid not null,
  context_kind text not null check(context_kind in ('project','phase','clause','requirement','task')),
  context_id uuid not null,
  responsibility text not null check(responsibility in ('consultant','auditor','responsible','collaborator')),
  assignee_id uuid not null references auth.users(id),
  assigned_by uuid not null references auth.users(id),
  assigned_at timestamptz not null default now(),
  superseded_at timestamptz,
  superseded_by uuid references auth.users(id),
  foreign key(implementation_id,organization_id) references public.implementations(id,organization_id)
);
create unique index iso_context_responsibility_current
  on public.iso_context_responsibilities(organization_id,implementation_id,context_kind,context_id,responsibility)
  where superseded_at is null;
alter table public.iso_context_responsibilities enable row level security;
revoke all on public.iso_context_responsibilities from public,anon,authenticated;

create function public.iso_assign_context(p_impl uuid,p_kind text,p_context uuid,p_role text,p_assignee uuid)
returns uuid language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); actor uuid:=auth.uid(); imp public.implementations%rowtype; prior public.iso_context_responsibilities%rowtype; assigned uuid; in_scope boolean;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  if p_kind is null or p_kind not in ('project','phase','clause','requirement','task')
    or p_role is null or p_role not in ('consultant','auditor','responsible','collaborator')
    or p_assignee is null or p_context is null then raise invalid_parameter_value; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_impl::text,135));
  select * into strict imp from public.implementations where id=p_impl and organization_id=org and status<>'cancelled' and archived_at is null;
  in_scope:=case p_kind
    when 'project' then p_context=coalesce(imp.project_id,imp.id)
    when 'phase' then exists(select from public.implementation_phases where id=p_context and organization_id=org and implementation_id=p_impl and status<>'archived')
    when 'clause' then exists(select from public.implementation_clauses where id=p_context and organization_id=org and implementation_id=p_impl and status<>'archived')
    when 'requirement' then exists(select from public.implementation_requirements where id=p_context and organization_id=org and implementation_id=p_impl and status<>'archived')
    when 'task' then exists(select from public.implementation_tasks where id=p_context and organization_id=org and implementation_id=p_impl and status not in ('cancelled','archived'))
  end;
  if not coalesce(in_scope,false) then raise no_data_found; end if;
  if not exists(select from public.organization_members where organization_id=org and user_id=p_assignee and status='active'
    and (p_role not in ('consultant','auditor') or coalesce(profile_key,role_key)=p_role))
    and not (p_role in ('responsible','collaborator') and exists(
      select from public.customer_portal_members where organization_id=org and customer_id=imp.customer_id
       and user_id=p_assignee and status='active' and role_key<>'viewer'
    )) then raise check_violation using message='A pessoa não pertence ao contexto ou não possui o perfil exigido.'; end if;
  select * into prior from public.iso_context_responsibilities where organization_id=org and implementation_id=p_impl
    and context_kind=p_kind and context_id=p_context and responsibility=p_role and superseded_at is null;
  if prior.assignee_id=p_assignee then return prior.id; end if;
  if prior.id is not null then update public.iso_context_responsibilities set superseded_at=now(),superseded_by=actor where id=prior.id; end if;
  insert into public.iso_context_responsibilities(organization_id,implementation_id,context_kind,context_id,responsibility,assignee_id,assigned_by)
  values(org,p_impl,p_kind,p_context,p_role,p_assignee,actor) returning id into assigned;
  if p_kind='task' and p_role='responsible' and exists(select from public.organization_members where organization_id=org and user_id=p_assignee and status='active') then
    update public.implementation_tasks set responsible_user_id=p_assignee,updated_by=actor,updated_at=now()
    where id=p_context and organization_id=org and implementation_id=p_impl and status<>'done';
  end if;
  insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,after_state,changed_by)
  values(p_impl,org,'implementation',p_impl,'context_responsibility_changed',jsonb_build_object('context',p_context,'kind',p_kind,'role',p_role,'assignment',assigned,'previous',prior.id),actor);
  return assigned;
end $$;
revoke all on function public.iso_assign_context(uuid,text,uuid,text,uuid) from public,anon;
grant execute on function public.iso_assign_context(uuid,text,uuid,text,uuid) to authenticated;

create function public.iso_context_team(p_impl uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); actor uuid:=auth.uid(); result jsonb;
begin
  if actor is null or org is null then raise insufficient_privilege; end if;
  if not exists(select from public.implementations where id=p_impl and organization_id=org and archived_at is null) then raise no_data_found; end if;
  select coalesce(jsonb_agg(to_jsonb(r)||jsonb_build_object('name',u.display_name) order by r.assigned_at desc,r.id),'[]') into result
  from public.iso_context_responsibilities r left join public.user_profiles u on u.user_id=r.assignee_id
  where r.organization_id=org and r.implementation_id=p_impl
    and (r.assignee_id=actor or public.has_org_role(org,array['admin','manager']));
  return result;
end $$;
revoke all on function public.iso_context_team(uuid) from public,anon;
grant execute on function public.iso_context_team(uuid) to authenticated;
