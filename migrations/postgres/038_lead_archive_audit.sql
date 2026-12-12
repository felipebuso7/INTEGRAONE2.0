-- Arquivamento auditável de leads. Migração aditiva e reexecutável: não remove dados nem políticas.
create table if not exists public.lead_archive_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  lead_id uuid not null,
  event_type text not null check (event_type in ('archived','restored')),
  reason text not null check (length(trim(reason)) >= 2),
  justification text not null check (length(trim(justification)) >= 5),
  performed_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint lead_archive_event_same_org foreign key (lead_id, organization_id) references public.leads(id, organization_id)
);

create index if not exists lead_archive_events_org_lead_idx
  on public.lead_archive_events(organization_id, lead_id, created_at desc);

alter table public.lead_archive_events enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='lead_archive_events' and policyname='lead_archive_events_read_scoped') then
    create policy lead_archive_events_read_scoped on public.lead_archive_events for select using (
      public.is_org_member(organization_id)
      and (public.has_org_role(organization_id, array['admin','manager','viewer']) or performed_by=auth.uid())
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='lead_archive_events' and policyname='lead_archive_events_insert_scoped') then
    create policy lead_archive_events_insert_scoped on public.lead_archive_events for insert with check (
      organization_id=public.active_org_id()
      and public.is_org_member(organization_id)
      and performed_by=auth.uid()
    );
  end if;
end $$;

create or replace function public.archive_lead_with_reason(
  p_lead_id uuid,
  p_reason text,
  p_justification text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org uuid;
  v_lead public.leads%rowtype;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  v_org := public.active_org_id();
  if v_org is null then raise exception 'Organização ativa não encontrada.' using errcode='42501'; end if;
  if length(trim(coalesce(p_reason,''))) < 2 then raise exception 'Selecione um motivo para o arquivamento.' using errcode='22023'; end if;
  if length(trim(coalesce(p_justification,''))) < 5 then raise exception 'Informe uma justificativa com pelo menos 5 caracteres.' using errcode='22023'; end if;
  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception 'Lead não encontrado.' using errcode='P0002'; end if;
  if v_lead.status='archived' then raise exception 'Lead já está arquivado.' using errcode='23505'; end if;
  if not (public.has_org_role(v_org,array['admin','manager']) or v_lead.assigned_to=auth.uid()) then raise exception 'Você não pode arquivar este lead.' using errcode='42501'; end if;
  update public.leads set status='archived', archived_at=now(), updated_by=auth.uid(), updated_at=now() where id=v_lead.id and organization_id=v_org;
  insert into public.lead_archive_events(organization_id,lead_id,event_type,reason,justification,performed_by)
    values(v_org,v_lead.id,'archived',trim(p_reason),trim(p_justification),auth.uid());
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),v_org,'lead_archived',jsonb_build_object('lead_id',v_lead.id,'reason',trim(p_reason)));
  return jsonb_build_object('lead',(select to_jsonb(l) from public.leads l where l.id=v_lead.id),'event',(select to_jsonb(e) from public.lead_archive_events e where e.lead_id=v_lead.id order by e.created_at desc limit 1));
end;
$$;

create or replace function public.restore_lead_with_reason(
  p_lead_id uuid,
  p_reason text,
  p_justification text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org uuid;
  v_lead public.leads%rowtype;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.' using errcode='42501'; end if;
  v_org := public.active_org_id();
  if v_org is null then raise exception 'Organização ativa não encontrada.' using errcode='42501'; end if;
  if length(trim(coalesce(p_reason,''))) < 2 or length(trim(coalesce(p_justification,''))) < 5 then raise exception 'Motivo e justificativa são obrigatórios para restaurar o lead.' using errcode='22023'; end if;
  select * into v_lead from public.leads where id=p_lead_id and organization_id=v_org for update;
  if not found then raise exception 'Lead não encontrado.' using errcode='P0002'; end if;
  if v_lead.status <> 'archived' then raise exception 'O lead já está ativo.' using errcode='23505'; end if;
  if v_lead.conversion_status='converted' then raise exception 'Lead convertido não pode ser restaurado.' using errcode='23505'; end if;
  if not public.has_org_role(v_org,array['admin','manager']) then raise exception 'Somente gestores podem restaurar leads.' using errcode='42501'; end if;
  update public.leads set status='active', archived_at=null, updated_by=auth.uid(), updated_at=now() where id=v_lead.id and organization_id=v_org;
  insert into public.lead_archive_events(organization_id,lead_id,event_type,reason,justification,performed_by)
    values(v_org,v_lead.id,'restored',trim(p_reason),trim(p_justification),auth.uid());
  insert into public.audit_events(actor_user_id,organization_id,event_type,metadata_json)
    values(auth.uid(),v_org,'lead_restored',jsonb_build_object('lead_id',v_lead.id));
  return jsonb_build_object('lead',(select to_jsonb(l) from public.leads l where l.id=v_lead.id));
end;
$$;

revoke all on function public.archive_lead_with_reason(uuid,text,text) from public;
revoke all on function public.restore_lead_with_reason(uuid,text,text) from public;
grant execute on function public.archive_lead_with_reason(uuid,text,text) to authenticated;
grant execute on function public.restore_lead_with_reason(uuid,text,text) to authenticated;
