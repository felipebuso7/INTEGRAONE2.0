-- Additive prerequisites of 092 without overwriting existing tasks or status checks.
alter table public.implementation_tasks
 add column if not exists priority text not null default 'normal' check(priority in ('low','normal','high','urgent')),
 add column if not exists expected_document text,
 add column if not exists created_by uuid references auth.users(id);

-- Kit pré-auditoria persistido e decisão de prontidão calculada no banco.
-- Aditiva, tenant-scoped e sem remoção de dados.

alter table public.implementations
  add column if not exists pre_audit_ready boolean not null default false,
  add column if not exists pre_audit_ready_at timestamptz,
  add column if not exists pre_audit_ready_by uuid references auth.users(id);

create index if not exists implementations_pre_audit_ready_idx
  on public.implementations(organization_id, pre_audit_ready, updated_at desc)
  where status <> 'cancelled';

create or replace function public.mark_implementation_pre_audit_ready(p_implementation_id uuid)
returns public.implementations
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_org uuid := public.active_org_id();
  v_impl public.implementations%rowtype;
  v_pending integer := 0;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager','operational','project_manager','consultant']) then
    raise insufficient_privilege;
  end if;
  select * into v_impl from public.implementations
  where id=p_implementation_id and organization_id=v_org and status <> 'cancelled' and public.integral_client_scope(v_org,customer_id,null) for update;
  if not found then raise exception using errcode='P0002', message='Implantação não encontrada.'; end if;

  if not exists(select 1 from public.implementation_items where organization_id=v_org and implementation_id=p_implementation_id and status<>'archived' and execution_status<>'archived') then
    raise exception using errcode='23514', message='Implantação sem requisitos ativos.';
  end if;
  with item_base as (
    select i.id, i.is_required, i.execution_status,
      (i.execution_status in ('approved','completed')
       or exists (select 1 from public.implementation_item_responses r where r.implementation_id=i.implementation_id and r.item_id=i.id and r.status in ('approved','completed'))
       or (exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('cancelled','archived')) and not exists (select 1 from public.implementation_tasks t where t.implementation_id=i.implementation_id and t.item_id=i.id and t.status not in ('done','cancelled','archived')))
       or (exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('cancelled','archived')) and not exists (select 1 from public.implementation_documents d where d.implementation_id=i.implementation_id and d.item_id=i.id and d.status not in ('approved','cancelled','archived')))
      ) as is_complete
    from public.implementation_items i
    where i.implementation_id=p_implementation_id and i.organization_id=v_org and i.status <> 'archived' and i.execution_status <> 'archived'
  )
  select count(*) into v_pending from item_base where is_required and not is_complete;
  if v_pending > 0 then raise exception using errcode='23514', message=format('Há %s requisito(s) obrigatório(s) pendente(s).', v_pending); end if;

  update public.implementations set pre_audit_ready=true, pre_audit_ready_at=now(), pre_audit_ready_by=auth.uid(), updated_at=now(), updated_by=coalesce(auth.uid(),updated_by)
  where id=p_implementation_id and organization_id=v_org returning * into v_impl;
  return v_impl;
end;
$$;

revoke all on function public.mark_implementation_pre_audit_ready(uuid) from public;
grant execute on function public.mark_implementation_pre_audit_ready(uuid) to authenticated;

create or replace function public.invalidate_implementation_pre_audit_ready()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  update public.implementations set pre_audit_ready=false, pre_audit_ready_at=null, pre_audit_ready_by=null, updated_at=now()
  where id=coalesce(new.implementation_id,old.implementation_id) and organization_id=coalesce(new.organization_id,old.organization_id) and pre_audit_ready=true;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

do $$ declare t text; begin
  foreach t in array array['implementation_items','implementation_item_responses','implementation_evidence','implementation_documents'] loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('create or replace trigger %I after insert or update or delete on public.%I for each row execute function public.invalidate_implementation_pre_audit_ready()', 'invalidate_pre_audit_ready_'||t, t);
    end if;
  end loop;
end $$;
