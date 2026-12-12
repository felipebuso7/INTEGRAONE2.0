-- GED documental da implantação ISO.
-- Aditiva, não destrutiva e compatível com os estados legados de implementation_documents.

alter table public.implementation_documents
  add column if not exists document_type text,
  add column if not exists phase_id uuid,
  add column if not exists customer_id uuid,
  add column if not exists version integer not null default 1,
  add column if not exists author_user_id uuid,
  add column if not exists approver_user_id uuid,
  add column if not exists approved_at timestamptz,
  add column if not exists review_periodicity text not null default 'none',
  add column if not exists next_review_date date,
  add column if not exists review_comment text,
  add column if not exists storage_path text,
  add column if not exists file_name text,
  add column if not exists file_size bigint,
  add column if not exists mime_type text,
  add column if not exists uploaded_by uuid,
  add column if not exists uploaded_at timestamptz;

do $$ begin
  alter table public.implementation_documents drop constraint if exists implementation_documents_status_check;
  alter table public.implementation_documents add constraint implementation_documents_status_check
    check (status in ('pending','received','approved','rejected','cancelled','archived','solicited','sent','in_review','needs_correction','obsolete','under_review'));
exception when duplicate_object then null; end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_phase_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_phase_org_fk
      foreign key (phase_id, organization_id) references public.implementation_phases(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_customer_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_customer_org_fk
      foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_author_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_author_org_fk
      foreign key (organization_id, author_user_id) references public.organization_members(organization_id, user_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_approver_org_fk') then
    alter table public.implementation_documents add constraint implementation_documents_approver_org_fk
      foreign key (organization_id, approver_user_id) references public.organization_members(organization_id, user_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_documents_review_periodicity_check') then
    alter table public.implementation_documents add constraint implementation_documents_review_periodicity_check
      check (review_periodicity in ('none','monthly','quarterly','semiannual','annual','custom'));
  end if;
end $$;

create table if not exists public.implementation_document_versions (
  id uuid primary key default gen_random_uuid(),
  implementation_document_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  version integer not null check (version > 0),
  file_name text not null check (length(trim(file_name)) >= 1),
  content_type text not null check (length(trim(content_type)) >= 3),
  file_size bigint not null check (file_size > 0),
  storage_path text not null unique,
  checksum text,
  status text not null default 'sent' check (status in ('sent','in_review','needs_correction','approved','obsolete')),
  comment text,
  uploaded_by uuid not null,
  uploaded_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_comment text,
  constraint implementation_doc_versions_document_fk foreign key (implementation_document_id) references public.implementation_documents(id) on delete cascade,
  constraint implementation_doc_versions_impl_org_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_doc_versions_uploader_fk foreign key (organization_id, uploaded_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_doc_versions_reviewer_fk foreign key (organization_id, reviewed_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint implementation_doc_versions_number_unique unique (implementation_document_id, version),
  constraint implementation_doc_versions_path_org_check check (storage_path like (organization_id::text || '/%'))
);

create table if not exists public.implementation_document_history (
  id uuid primary key default gen_random_uuid(),
  implementation_document_id uuid not null,
  implementation_id uuid not null,
  organization_id uuid not null,
  version integer,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint implementation_doc_history_document_fk foreign key (implementation_document_id) references public.implementation_documents(id) on delete cascade,
  constraint implementation_doc_history_impl_org_fk foreign key (implementation_id, organization_id) references public.implementations(id, organization_id) on delete cascade
);

create index if not exists implementation_documents_review_idx
  on public.implementation_documents(organization_id, implementation_id, next_review_date, status);
create index if not exists implementation_doc_versions_lookup_idx
  on public.implementation_document_versions(organization_id, implementation_id, implementation_document_id, version desc);
create index if not exists implementation_doc_history_lookup_idx
  on public.implementation_document_history(organization_id, implementation_id, implementation_document_id, changed_at desc);

-- Preenche cliente e fase para documentos já existentes e para novos documentos
-- copiados automaticamente da estrutura da implantação.
update public.implementation_documents d
set customer_id = i.customer_id,
    phase_id = p.id
from public.implementations i
join public.implementation_items ii on ii.id = d.item_id and ii.implementation_id = i.id and ii.organization_id = i.organization_id
join public.implementation_requirements ir on ir.id = ii.requirement_id and ir.implementation_id = i.id and ir.organization_id = i.organization_id
join public.implementation_clauses ic on ic.id = ir.clause_id and ic.implementation_id = i.id and ic.organization_id = i.organization_id
join public.implementation_phases p on p.id = ic.phase_id and p.implementation_id = i.id and p.organization_id = i.organization_id
where d.implementation_id = i.id and d.organization_id = i.organization_id
  and (d.customer_id is null or d.phase_id is null);

create or replace function public.enrich_implementation_document_context()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  update public.implementation_documents d
  set customer_id = i.customer_id,
      phase_id = p.id
  from public.implementations i
  join public.implementation_items ii on ii.id = new.item_id and ii.implementation_id = i.id and ii.organization_id = i.organization_id
  join public.implementation_requirements ir on ir.id = ii.requirement_id and ir.implementation_id = i.id and ir.organization_id = i.organization_id
  join public.implementation_clauses ic on ic.id = ir.clause_id and ic.implementation_id = i.id and ic.organization_id = i.organization_id
  join public.implementation_phases p on p.id = ic.phase_id and p.implementation_id = i.id and p.organization_id = i.organization_id
  where d.id = new.id and d.implementation_id = i.id and d.organization_id = i.organization_id;
  return new;
end;
$$;

drop trigger if exists implementation_documents_context_after_insert on public.implementation_documents;
create trigger implementation_documents_context_after_insert
after insert on public.implementation_documents
for each row execute function public.enrich_implementation_document_context();

alter table public.implementation_document_versions enable row level security;
alter table public.implementation_document_history enable row level security;

do $$ declare t text; begin
  foreach t in array array['implementation_document_versions','implementation_document_history'] loop
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;

drop policy if exists integralone_iso_document_storage_read on storage.objects;
create policy integralone_iso_document_storage_read on storage.objects for select to authenticated
using (
  bucket_id = 'integralone-documents'
  and split_part(name, '/', 1) = public.active_org_id()::text
  and (
    public.is_org_member(public.active_org_id())
    or exists (
      select 1 from public.implementation_document_versions v
      join public.implementation_documents d on d.id = v.implementation_document_id
      join public.implementations i on i.id = d.implementation_id and i.organization_id = d.organization_id
      join public.customer_portal_members m on m.organization_id = i.organization_id and m.customer_id = i.customer_id and m.user_id = auth.uid() and m.status = 'active'
      where v.storage_path = name and v.organization_id = public.active_org_id()
    )
  )
);
