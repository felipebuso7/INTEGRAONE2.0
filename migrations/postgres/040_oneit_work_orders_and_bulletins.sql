-- OneIT e fechamento financeiro. Migration aditiva e reexecutável.
-- Requer 023 (GED), 025 (medições), 028/029 (operações não ISO).

create table if not exists public.oneit_work_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  operation_id uuid not null,
  title text not null,
  technician_user_id uuid not null,
  status text not null default 'assigned' check (status in ('assigned','in_progress','submitted','rework','validated','closed','cancelled')),
  execution_description text,
  checklist jsonb not null default '[]'::jsonb,
  materials jsonb not null default '[]'::jsonb,
  photo_document_ids uuid[] not null default '{}'::uuid[],
  signature_document_id uuid,
  check_in_at timestamptz,
  check_out_at timestamptz,
  manager_user_id uuid,
  manager_reviewed_at timestamptz,
  rto_validated boolean not null default false,
  pricing_items jsonb not null default '[]'::jsonb,
  priced_total numeric(14,2) not null default 0 check (priced_total >= 0),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint oneit_work_orders_id_org_unique unique (id, organization_id),
  constraint oneit_work_orders_operation_org_fk foreign key (operation_id, organization_id) references public.service_operations(id, organization_id) on delete restrict,
  constraint oneit_work_orders_technician_org_fk foreign key (organization_id, technician_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint oneit_work_orders_manager_org_fk foreign key (organization_id, manager_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint oneit_work_orders_signature_org_fk foreign key (signature_document_id, organization_id) references public.documents(id, organization_id) on delete restrict
);

create table if not exists public.oneit_work_order_history (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null,
  organization_id uuid not null,
  action text not null,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  snapshot jsonb not null default '{}'::jsonb,
  constraint oneit_history_work_order_org_fk foreign key (work_order_id, organization_id) references public.oneit_work_orders(id, organization_id) on delete cascade
);

create table if not exists public.measurement_bulletins (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  competency_id uuid not null,
  status text not null default 'draft' check (status in ('draft','approved','sent','failed','closed')),
  pdf_document_id uuid,
  created_by uuid not null references auth.users(id),
  approved_by uuid,
  approved_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint measurement_bulletins_id_org_unique unique (id, organization_id),
  constraint measurement_bulletins_competency_org_fk foreign key (competency_id, organization_id) references public.measurement_competencies(id, organization_id) on delete restrict,
  constraint measurement_bulletins_pdf_org_fk foreign key (pdf_document_id, organization_id) references public.documents(id, organization_id) on delete restrict,
  constraint measurement_bulletins_approved_org_fk foreign key (organization_id, approved_by) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint measurement_bulletins_unique_competency unique (competency_id)
);

create table if not exists public.measurement_bulletin_deliveries (
  id uuid primary key default gen_random_uuid(),
  bulletin_id uuid not null,
  organization_id uuid not null,
  recipient_email text not null,
  status text not null check (status in ('pending','sent','failed')),
  provider_message_id text,
  error_message text,
  sent_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint bulletin_deliveries_bulletin_org_fk foreign key (bulletin_id, organization_id) references public.measurement_bulletins(id, organization_id) on delete cascade
);

create index if not exists oneit_work_orders_org_status_idx on public.oneit_work_orders(organization_id, status, updated_at desc);
create index if not exists oneit_work_orders_operation_idx on public.oneit_work_orders(organization_id, operation_id);
create index if not exists oneit_history_work_order_idx on public.oneit_work_order_history(organization_id, work_order_id, changed_at desc);
create index if not exists measurement_bulletins_org_status_idx on public.measurement_bulletins(organization_id, status, updated_at desc);
create index if not exists bulletin_deliveries_bulletin_idx on public.measurement_bulletin_deliveries(organization_id, bulletin_id, created_at desc);

do $$ declare t text; begin
  foreach t in array array['oneit_work_orders','oneit_work_order_history','measurement_bulletins','measurement_bulletin_deliveries'] loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname=t||'_read_scoped') then
      execute format('create policy %I on public.%I for select to authenticated using (organization_id=public.active_org_id() and public.is_org_member(organization_id))', t||'_read_scoped', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname=t||'_write_scoped') then
      execute format('create policy %I on public.%I for all to authenticated using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational''])) with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array[''admin'',''manager'',''operational'']))', t||'_write_scoped', t);
    end if;
  end loop;
end $$;

-- O Financeiro pode fechar o fluxo de medições e materializar o BM/PDF,
-- sem ganhar permissão de execução técnica da OS.
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='measurement_competencies' and policyname='measurement_finance_manage') then
    create policy measurement_finance_manage on public.measurement_competencies for all to authenticated
      using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']))
      with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='documents' and policyname='documents_finance_bulletin_insert') then
    create policy documents_finance_bulletin_insert on public.documents for insert to authenticated
      with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']) and classification='Boletim de medição');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='measurement_bulletins' and policyname='measurement_bulletins_finance_write') then
    create policy measurement_bulletins_finance_write on public.measurement_bulletins for all to authenticated
      using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']))
      with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='measurement_bulletin_deliveries' and policyname='bulletin_deliveries_finance_write') then
    create policy bulletin_deliveries_finance_write on public.measurement_bulletin_deliveries for all to authenticated
      using (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']))
      with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='document_versions' and policyname='document_versions_finance_insert') then
    create policy document_versions_finance_insert on public.document_versions for insert to authenticated
      with check (organization_id=public.active_org_id() and public.has_org_role(organization_id,array['finance']));
  end if;
end $$;
