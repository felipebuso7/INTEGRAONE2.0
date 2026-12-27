-- Reuse gi_editions and gi_nodes as the authoritative version and requirement keys.
-- Keep the existing adoption format intact while exposing typed authoring records.
create table public.gi_requirement_assets (
  edition uuid not null,
  id uuid not null default gen_random_uuid(),
  requirement uuid not null,
  kind text not null check (kind in ('question','evidence','document')),
  title text not null check (length(trim(title)) between 2 and 500),
  instructions text not null default '',
  position integer not null check (position > 0),
  primary key (edition,id),
  foreign key (edition,requirement) references public.gi_nodes(edition,id),
  unique (edition,requirement,kind,position)
);

create table public.gi_journey_models (
  edition uuid primary key references public.gi_editions(id),
  title text not null check (length(trim(title)) between 2 and 500)
);
create table public.gi_journey_phases (
  edition uuid not null references public.gi_journey_models(edition),
  id uuid not null default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 500),
  position integer not null check (position > 0),
  primary key (edition,id),
  unique (edition,position)
);
create table public.gi_model_roles (
  edition uuid not null references public.gi_editions(id),
  id uuid not null default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 240),
  primary key (edition,id),
  unique (edition,name)
);
create table public.gi_journey_activities (
  edition uuid not null,
  id uuid not null default gen_random_uuid(),
  phase uuid not null,
  responsible uuid,
  approver uuid,
  title text not null check (length(trim(title)) between 2 and 500),
  kind text not null check (kind in ('task','rite','milestone')),
  position integer not null check (position > 0),
  deadline_days integer check (deadline_days between 0 and 3650),
  primary key (edition,id),
  foreign key (edition,phase) references public.gi_journey_phases(edition,id),
  foreign key (edition,responsible) references public.gi_model_roles(edition,id),
  foreign key (edition,approver) references public.gi_model_roles(edition,id),
  unique (edition,phase,position)
);
create table public.gi_activity_requirements (
  edition uuid not null,
  activity uuid not null,
  requirement uuid not null,
  primary key (edition,activity,requirement),
  foreign key (edition,activity) references public.gi_journey_activities(edition,id),
  foreign key (edition,requirement) references public.gi_nodes(edition,id)
);
create index gi_activity_requirement_lookup on public.gi_activity_requirements(edition,requirement);

-- New tables are closed to mutations until version-aware authoring and snapshot
-- materialization are wired into the catalogue workflow.
do $$
declare relation text;
begin
  foreach relation in array array['gi_requirement_assets','gi_journey_models','gi_journey_phases',
    'gi_model_roles','gi_journey_activities','gi_activity_requirements'] loop
    execute format('alter table public.%I enable row level security',relation);
    execute format('revoke all on public.%I from public,anon,authenticated',relation);
    execute format('grant select on public.%I to authenticated',relation);
    execute format('create policy iso_editor_read on public.%I for select to authenticated using (public.gi_editor())',relation);
  end loop;
end $$;

-- Serialize writes with the edition row used by the catalogue publisher. Older
-- edition headers may transition from published to withdrawn without changing content.
create function public.guard_iso_edition_content()
returns trigger language plpgsql set search_path=pg_catalog,public as $$
declare edition_id uuid;
declare edition_state text;
begin
  if tg_op='UPDATE' and old.edition is distinct from new.edition then
    raise check_violation using message='O conteúdo não pode mudar de edição.';
  end if;
  edition_id:=case when tg_op='DELETE' then old.edition else new.edition end;
  select state into strict edition_state from public.gi_editions where id=edition_id for update;
  if edition_state<>'draft' then
    raise check_violation using message='Crie um rascunho para alterar uma edição publicada ou retirada.';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;

do $$
declare relation text;
begin
  foreach relation in array array['gi_nodes','gi_requirement_assets','gi_journey_models','gi_journey_phases',
    'gi_model_roles','gi_journey_activities','gi_activity_requirements'] loop
    execute format('create trigger iso_edition_content_guard before insert or update or delete on public.%I
      for each row execute function public.guard_iso_edition_content()',relation);
  end loop;
end $$;

create function public.guard_iso_edition_header()
returns trigger language plpgsql set search_path=pg_catalog,public as $$
begin
  if old.state<>'draft' then
    if tg_op='UPDATE' and old.state='published' and new.state='withdrawn'
      and (to_jsonb(old)-'state')=(to_jsonb(new)-'state') then return new; end if;
    raise check_violation using message='A edição publicada é imutável.';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
create trigger iso_edition_header_guard before update or delete on public.gi_editions
  for each row execute function public.guard_iso_edition_header();


-- Provisioning owns snapshots, including the replacement of the initial
-- legacy snapshot by the contracted version within the creation transaction.
revoke all on public.implementation_model_snapshots from public,anon,authenticated;
grant select on public.implementation_model_snapshots to authenticated;

-- An audit references exactly one tenant implementation. All its records
-- inherit that boundary through composite FKs. sgq_records remains the
-- historical ledger for the current UI.
create unique index if not exists iso_audit_implementation_boundary
  on public.implementations(organization_id,id);
create table public.iso_audits (
  organization_id uuid not null,
  implementation_id uuid not null,
  id uuid not null default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 500),
  status text not null default 'draft' check (status in ('draft','scheduled','running','closed','cancelled')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (organization_id,id),
  foreign key (organization_id,implementation_id) references public.implementations(organization_id,id)
);
create index iso_audits_implementation_idx on public.iso_audits(organization_id,implementation_id);

-- Plans, checklist entries, findings and effectiveness checks are append-only
-- revisions. Existing NC/PAC continue to live in their operational tables.
create table public.iso_audit_entries (
  organization_id uuid not null,
  audit_id uuid not null,
  id uuid not null default gen_random_uuid(),
  entry_kind text not null check (entry_kind in ('plan','checklist','finding','effectiveness')),
  entry_key uuid not null default gen_random_uuid(),
  revision integer not null default 1 check (revision>0),
  details jsonb not null check (jsonb_typeof(details)='object'),
  actor uuid not null references auth.users(id),
  recorded_at timestamptz not null default now(),
  primary key (organization_id,id),
  foreign key (organization_id,audit_id) references public.iso_audits(organization_id,id),
  unique (organization_id,audit_id,entry_kind,entry_key,revision)
);
alter table public.iso_audits enable row level security;
alter table public.iso_audit_entries enable row level security;
revoke all on public.iso_audits,public.iso_audit_entries from public,anon,authenticated;
grant select on public.iso_audits,public.iso_audit_entries to authenticated;
create policy iso_audit_internal_read on public.iso_audits for select to authenticated using (
  organization_id=public.active_org_id()
  and public.has_org_role(organization_id,array['admin','manager'])
  and exists(select 1 from public.implementations i where i.id=iso_audits.implementation_id
    and i.organization_id=iso_audits.organization_id)
);
create policy iso_audit_entry_internal_read on public.iso_audit_entries for select to authenticated using (
  exists(select 1 from public.iso_audits a where a.organization_id=iso_audit_entries.organization_id and a.id=iso_audit_entries.audit_id)
);

-- Existing permissive policies authorize operations. These policies add a
-- mandatory tenant boundary, including the portal's two upload namespaces.
create policy iso_private_object_insert_boundary on storage.objects
as restrictive for insert to authenticated with check (
  bucket_id <> 'integralone-documents'
  or (split_part(name,'/',1)=public.active_org_id()::text and public.is_org_member(public.active_org_id()))
  or exists (
    select 1 from public.customer_portal_members m
    where m.user_id=auth.uid() and m.status='active'
      and m.organization_id::text=split_part(objects.name,'/',1)
      and m.id=public.portal_member_for_org(m.organization_id)
      and (
        (split_part(objects.name,'/',2)='portal' and split_part(objects.name,'/',3)=auth.uid()::text)
        or (split_part(objects.name,'/',2)='implementations' and exists (
          select 1 from public.implementation_items ii
          join public.implementations i on i.organization_id=ii.organization_id and i.id=ii.implementation_id
          where i.organization_id=m.organization_id and i.customer_id=m.customer_id
            and i.id::text=split_part(objects.name,'/',3)
            and ii.id::text=split_part(objects.name,'/',4)
            and ii.status<>'archived' and i.archived_at is null
        ))
      )
  )
);
