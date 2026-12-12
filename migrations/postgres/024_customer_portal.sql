-- Portal externo do cliente. Não destrutiva; requer migrations 014, 022 e 023.

alter table if exists public.calendar_events add column if not exists client_visible boolean not null default false;
alter table if exists public.documents add column if not exists client_visible boolean not null default false;

create table if not exists public.customer_portal_members (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  customer_id uuid not null, user_id uuid not null references auth.users(id) on delete restrict,
  role_key text not null check (role_key in ('manager','operational','viewer')),
  status text not null default 'active' check (status in ('active','inactive')),
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint portal_members_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint portal_members_unique unique (organization_id, customer_id, user_id),
  constraint portal_members_id_org_unique unique (id, organization_id)
);

create table if not exists public.customer_portal_project_access (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid not null, project_id uuid not null,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  constraint portal_project_access_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete cascade,
  constraint portal_project_access_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint portal_project_access_unique unique (portal_member_id, project_id),
  constraint portal_project_access_id_org_unique unique (id, organization_id)
);

create table if not exists public.customer_portal_comments (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid not null, author_user_id uuid not null references auth.users(id),
  project_id uuid, task_id uuid, document_id uuid, event_id uuid, body text not null check (length(trim(body)) between 2 and 4000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint portal_comments_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete cascade,
  constraint portal_comments_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint portal_comments_task_org_fk foreign key (task_id, organization_id) references public.project_tasks(id, organization_id) on delete cascade,
  constraint portal_comments_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete cascade,
  constraint portal_comments_event_org_fk foreign key (event_id, organization_id) references public.calendar_events(id, organization_id) on delete cascade,
  constraint portal_comments_target_check check (project_id is not null or task_id is not null or document_id is not null or event_id is not null)
);

create table if not exists public.customer_portal_evidence (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid not null, uploaded_by uuid not null references auth.users(id),
  project_id uuid, task_id uuid, document_id uuid, title text not null, storage_path text not null unique, content_type text not null, file_size bigint not null check (file_size > 0),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint portal_evidence_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete cascade,
  constraint portal_evidence_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade,
  constraint portal_evidence_task_org_fk foreign key (task_id, organization_id) references public.project_tasks(id, organization_id) on delete cascade,
  constraint portal_evidence_document_org_fk foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete cascade,
  constraint portal_evidence_target_check check (project_id is not null or task_id is not null or document_id is not null)
);

create table if not exists public.customer_portal_audit (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, portal_member_id uuid, user_id uuid references auth.users(id),
  action text not null, target_type text, target_id uuid, created_at timestamptz not null default now(), metadata jsonb not null default '{}'::jsonb,
  constraint portal_audit_member_org_fk foreign key (portal_member_id, organization_id) references public.customer_portal_members(id, organization_id) on delete set null
);

create index if not exists portal_members_user_idx on public.customer_portal_members(organization_id, user_id, status);
create index if not exists portal_project_access_member_idx on public.customer_portal_project_access(organization_id, portal_member_id, project_id);
create index if not exists portal_comments_target_idx on public.customer_portal_comments(organization_id, project_id, task_id, document_id, event_id, created_at desc);
create index if not exists portal_evidence_target_idx on public.customer_portal_evidence(organization_id, project_id, task_id, document_id, created_at desc);
create index if not exists portal_audit_idx on public.customer_portal_audit(organization_id, portal_member_id, created_at desc);

create or replace function public.portal_member_for_org(p_org uuid)
returns uuid language sql stable security definer set search_path = public, auth, pg_temp
as $$ select id from public.customer_portal_members where organization_id = p_org and user_id = auth.uid() and status = 'active' limit 1 $$;
create or replace function public.portal_has_project(p_org uuid, p_project uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$ select exists(select 1 from public.customer_portal_project_access a join public.customer_portal_members m on m.id=a.portal_member_id and m.organization_id=a.organization_id where a.organization_id=p_org and a.project_id=p_project and m.user_id=auth.uid() and m.status='active') $$;
revoke all on function public.portal_member_for_org(uuid) from public;
revoke all on function public.portal_has_project(uuid, uuid) from public;
grant execute on function public.portal_member_for_org(uuid) to authenticated;
grant execute on function public.portal_has_project(uuid, uuid) to authenticated;

alter table public.customer_portal_members enable row level security;
alter table public.customer_portal_project_access enable row level security;
alter table public.customer_portal_comments enable row level security;
alter table public.customer_portal_evidence enable row level security;
alter table public.customer_portal_audit enable row level security;

create policy portal_members_self_read on public.customer_portal_members for select to authenticated using (user_id = auth.uid() and status='active');
create policy portal_members_admin_manage on public.customer_portal_members for all to authenticated using (public.has_org_role(organization_id, array['admin','manager'])) with check (public.has_org_role(organization_id, array['admin','manager']));
create policy portal_project_access_self_read on public.customer_portal_project_access for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_project_access_admin_manage on public.customer_portal_project_access for all to authenticated using (public.has_org_role(organization_id, array['admin','manager'])) with check (public.has_org_role(organization_id, array['admin','manager']));
create policy portal_comments_read on public.customer_portal_comments for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_comments_insert on public.customer_portal_comments for insert to authenticated with check (portal_member_id = public.portal_member_for_org(organization_id) and author_user_id = auth.uid());
create policy portal_evidence_self_read on public.customer_portal_evidence for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_evidence_insert on public.customer_portal_evidence for insert to authenticated with check (portal_member_id = public.portal_member_for_org(organization_id) and uploaded_by = auth.uid());
create policy portal_audit_self_read on public.customer_portal_audit for select to authenticated using (portal_member_id = public.portal_member_for_org(organization_id));
create policy portal_audit_insert on public.customer_portal_audit for insert to authenticated with check (portal_member_id = public.portal_member_for_org(organization_id) and user_id = auth.uid());

create policy projects_portal_read on public.projects for select to authenticated using (public.portal_has_project(organization_id, id));
create policy project_tasks_portal_read on public.project_tasks for select to authenticated using (public.portal_has_project(organization_id, project_id));
create policy calendar_events_portal_read on public.calendar_events for select to authenticated using (client_visible and public.portal_has_project(organization_id, project_id));
create policy documents_portal_read on public.documents for select to authenticated using (client_visible and (public.portal_has_project(organization_id, project_id) or exists (select 1 from public.customer_portal_members m where m.organization_id=documents.organization_id and m.customer_id=documents.customer_id and m.user_id=auth.uid() and m.status='active')));
