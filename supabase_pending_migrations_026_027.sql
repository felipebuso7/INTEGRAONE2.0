-- PACOTE MANUAL 026 -> 027 — projeto Supabase IntegraOne
-- Não executar em outro projeto. Revisar no SQL Editor antes de executar.
-- 026 é policy-only e depende de 023/024; 027 depende de 001/023.
-- O pacote não altera dados nem cria bucket público.

-- 026 — leitura segura de versões e Storage pelo Portal do Cliente
-- Esta migration local usa DROP POLICY IF EXISTS apenas para substituir
-- policies nomeadas, sem remover tabelas, dados ou buckets. Se a regra local
-- de operação proibir qualquer DROP, pare e revise manualmente antes de executar.
drop policy if exists document_versions_portal_read on public.document_versions;
create policy document_versions_portal_read on public.document_versions
for select to authenticated
using (
  exists (
    select 1 from public.documents d
    where d.id = document_versions.document_id
      and d.organization_id = document_versions.organization_id
      and d.client_visible = true
      and d.status <> 'archived'
      and (
        public.portal_has_project(d.organization_id, d.project_id)
        or exists (
          select 1 from public.customer_portal_members m
          where m.organization_id = d.organization_id
            and m.customer_id = d.customer_id
            and m.user_id = auth.uid()
            and m.status = 'active'
        )
      )
  )
);

drop policy if exists integralone_documents_storage_read on storage.objects;
create policy integralone_documents_storage_read on storage.objects
for select to authenticated
using (
  bucket_id = 'integralone-documents'
  and (
    (split_part(name, '/', 1) = public.active_org_id()::text and public.is_org_member(public.active_org_id()))
    or exists (
      select 1 from public.customer_portal_members m
      where m.organization_id::text = split_part(name, '/', 1)
        and m.user_id = auth.uid()
        and m.status = 'active'
    )
  )
);

-- 027 — identidade visual por organização, sem bucket público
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
  changed_by = auth.uid() and public.has_org_role(organization_id, array['admin','manager'])
);

drop policy if exists organizations_member_branding_read on public.organizations;
create policy organizations_member_branding_read on public.organizations
for select to authenticated using (public.is_org_member(id));

-- Consultas de verificação — somente leitura.
select table_name from information_schema.tables
where table_schema = 'public' and table_name = 'organization_branding_history';

select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'organizations'
  and column_name in ('display_name','logo_path','primary_color','secondary_color','institutional_data','document_settings')
order by column_name;

select schemaname, tablename, policyname, cmd
from pg_policies
where (tablename = 'organization_branding_history' and schemaname = 'public')
   or (tablename = 'objects' and schemaname = 'storage')
order by schemaname, tablename, policyname;
