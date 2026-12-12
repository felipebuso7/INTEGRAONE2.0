-- Dependências e histórico operacional de projetos/tarefas.
-- Não destrutiva: apenas adiciona coluna, índice, FK composta e amplia a função de auditoria.

alter table public.project_tasks
  add column if not exists depends_on_task_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'project_tasks_id_org_unique') then
    alter table public.project_tasks
      add constraint project_tasks_id_org_unique unique (id, organization_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'project_tasks_dependency_org_fk') then
    alter table public.project_tasks
      add constraint project_tasks_dependency_org_fk
      foreign key (depends_on_task_id, organization_id)
      references public.project_tasks(id, organization_id)
      on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'project_tasks_not_self_dependent') then
    alter table public.project_tasks
      add constraint project_tasks_not_self_dependent
      check (depends_on_task_id is null or depends_on_task_id <> id);
  end if;
end $$;

create index if not exists project_tasks_dependency_idx
  on public.project_tasks(organization_id, depends_on_task_id);

create or replace function public.record_audit_event(
  p_event_type text,
  p_target_user_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_org uuid := public.active_org_id();
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  if p_event_type not in (
    'password_changed','organization_created','active_organization_changed',
    'member_added','member_role_changed','member_status_changed',
    'lead_converted_to_customer','team_created','team_updated',
    'project_created','project_updated','project_archived',
    'project_task_created','project_task_updated'
  ) then raise exception 'Evento de auditoria inválido.' using errcode='22023'; end if;
  if v_org is null and p_event_type <> 'password_changed' then
    raise exception 'Organização ativa necessária.' using errcode='42501';
  end if;
  insert into public.audit_events(actor_user_id,organization_id,event_type,target_user_id,metadata_json)
    values(auth.uid(),v_org,p_event_type,p_target_user_id,coalesce(p_metadata,'{}'::jsonb));
end;
$$;

revoke all on function public.record_audit_event(text,uuid,jsonb) from public;
grant execute on function public.record_audit_event(text,uuid,jsonb) to authenticated;
