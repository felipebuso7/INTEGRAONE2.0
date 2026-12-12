-- Compatibilidade final da auditoria para instalações remotas que ficaram
-- com record_audit_event anterior às jornadas de projetos e normas.
-- Não remove dados, não altera políticas e é seguro para reexecução.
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
    'lead_converted_to_customer','lead_archived','lead_restored',
    'team_created','team_updated','project_created','project_updated',
    'project_archived','project_task_created','project_task_updated',
    'standard_created','standard_updated','standard_archived',
    'implementation_created','implementation_updated','implementation_archived',
    'implementation_item_updated','implementation_task_updated',
    'implementation_document_uploaded','implementation_document_reviewed'
  ) then raise exception 'Evento de auditoria inválido.' using errcode='22023'; end if;
  if v_org is null and p_event_type <> 'password_changed' then raise exception 'Organização ativa necessária.' using errcode='42501'; end if;
  insert into public.audit_events(actor_user_id, organization_id, event_type, target_user_id, metadata_json)
    values (auth.uid(), v_org, p_event_type, p_target_user_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;
revoke all on function public.record_audit_event(text, uuid, jsonb) from public;
grant execute on function public.record_audit_event(text, uuid, jsonb) to authenticated;
