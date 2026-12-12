-- Identidade visual por organização. Não destrutiva; requer 001 e 023.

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

-- The existing private bucket is reused; no public bucket is created.
