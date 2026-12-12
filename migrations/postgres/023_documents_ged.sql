-- GED e documentos versionados. Não destrutiva.
-- Requer migrations 001, 014, 016 e 017.

do $$ begin
  if to_regclass('public.implementation_tasks') is not null and not exists (select 1 from pg_constraint where conname = 'implementation_tasks_id_org_unique') then
    alter table public.implementation_tasks add constraint implementation_tasks_id_org_unique unique (id, organization_id);
  end if;
end $$;

insert into storage.buckets (id, name, public)
values ('integralone-documents', 'integralone-documents', false)
on conflict (id) do update set public = false;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  title text not null check (length(trim(title)) >= 2),
  classification text not null check (length(trim(classification)) >= 2),
  customer_id uuid,
  contract_id uuid,
  project_id uuid,
  standard_id uuid,
  project_task_id uuid,
  implementation_task_id uuid,
  status text not null default 'pending' check (status in ('draft','pending','approved','rejected','archived')),
  author_user_id uuid not null,
  approved_by uuid,
  approved_at timestamptz,
  current_version integer not null default 1 check (current_version > 0),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint documents_id_org_unique unique (id, organization_id),
  constraint documents_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint documents_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint documents_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint documents_standard_fk foreign key (standard_id) references public.standards(id) on delete restrict,
  constraint documents_project_task_org_fk foreign key (project_task_id, organization_id) references public.project_tasks(id, organization_id) on delete restrict,
  constraint documents_implementation_task_org_fk foreign key (implementation_task_id, organization_id) references public.implementation_tasks(id, organization_id) on delete restrict,
  constraint documents_author_org_fk foreign key (organization_id, author_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint documents_approver_org_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  organization_id uuid not null,
  version integer not null check (version > 0),
  file_name text not null check (length(trim(file_name)) >= 1),
  content_type text not null check (length(trim(content_type)) >= 3),
  file_size bigint not null check (file_size > 0),
  storage_path text not null unique,
  checksum text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint document_versions_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete cascade,
  constraint document_versions_number_unique unique (document_id, version),
  constraint document_versions_path_org_check check (storage_path like (organization_id::text || '/%'))
);

create index if not exists documents_org_status_idx on public.documents(organization_id, status, updated_at desc);
create index if not exists documents_org_links_idx on public.documents(organization_id, customer_id, contract_id, project_id);
create index if not exists document_versions_document_idx on public.document_versions(organization_id, document_id, version desc);

alter table public.documents enable row level security;
alter table public.document_versions enable row level security;

drop policy if exists documents_read_scoped on public.documents;
create policy documents_read_scoped on public.documents for select to authenticated
using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists documents_write_scoped on public.documents;
create policy documents_write_scoped on public.documents for all to authenticated
using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']))
with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
drop policy if exists document_versions_read_scoped on public.document_versions;
create policy document_versions_read_scoped on public.document_versions for select to authenticated
using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
drop policy if exists document_versions_insert_scoped on public.document_versions;
create policy document_versions_insert_scoped on public.document_versions for insert to authenticated
with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));

drop policy if exists integralone_documents_storage_read on storage.objects;
create policy integralone_documents_storage_read on storage.objects for select to authenticated
using (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.is_org_member(public.active_org_id()));
drop policy if exists integralone_documents_storage_insert on storage.objects;
create policy integralone_documents_storage_insert on storage.objects for insert to authenticated
with check (bucket_id = 'integralone-documents' and split_part(name, '/', 1) = public.active_org_id()::text and public.has_org_role(public.active_org_id(), array['admin','manager','operational']));

