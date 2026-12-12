-- Migration 027 — identidade visual por organização.
-- Execução manual no SQL Editor do projeto Supabase IntegraOne.
-- Não cria bucket público, não remove dados nem tabelas.

alter table if exists public.organizations
  add column if not exists display_name text,
  add column if not exists logo_path text,
  add column if not exists primary_color text not null default '#1D4ED8',
  add column if not exists secondary_color text not null default '#164E63',
  add column if not exists institutional_data jsonb not null default '{}'::jsonb,
  add column if not exists document_settings jsonb not null default '{}'::jsonb;

create table if not exists public.organization_branding_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  version integer not null check (version > 0),
  display_name text,
  logo_path text,
  primary_color text not null,
  secondary_color text not null,
  institutional_data jsonb not null default '{}'::jsonb,
  document_settings jsonb not null default '{}'::jsonb,
  changed_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint organization_branding_version_unique unique (organization_id, version)
);

create index if not exists organization_branding_history_org_idx
  on public.organization_branding_history(organization_id, version desc);

alter table public.organization_branding_history enable row level security;

drop policy if exists organization_branding_history_read on public.organization_branding_history;
create policy organization_branding_history_read on public.organization_branding_history
for select to authenticated using (public.is_org_member(organization_id));

drop policy if exists organization_branding_history_insert on public.organization_branding_history;
create policy organization_branding_history_insert on public.organization_branding_history
for insert to authenticated with check (
  changed_by = auth.uid()
  and public.has_org_role(organization_id, array['admin','manager'])
);

drop policy if exists organizations_member_branding_read on public.organizations;
create policy organizations_member_branding_read on public.organizations
for select to authenticated using (public.is_org_member(id));

-- O bucket integralone-documents deve permanecer privado e já existente.

-- Verificações pós-execução (somente leitura).
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'organizations'
  and column_name in ('display_name','logo_path','primary_color','secondary_color','institutional_data','document_settings')
order by column_name;

select table_name, constraint_name, constraint_type
from information_schema.table_constraints
where table_schema = 'public'
  and table_name = 'organization_branding_history'
order by constraint_name;

select n.nspname as schema_name, c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'organization_branding_history';

select schemaname, tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and (tablename = 'organization_branding_history' or policyname = 'organizations_member_branding_read')
order by tablename, policyname;

select id, name, public
from storage.buckets
where id = 'integralone-documents';
