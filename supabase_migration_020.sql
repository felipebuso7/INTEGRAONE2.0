-- Treinamentos, turmas, participantes, materiais, evidências e certificados.
-- Requer migrations 014, 017 e 019. Não destrutiva.

create table if not exists public.trainings (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  contract_id uuid not null, service_id uuid not null, project_id uuid,
  execution_model_code text not null default 'TREINAMENTO' check (execution_model_code = 'TREINAMENTO'),
  name text not null, description text, instructor_user_id uuid not null, status text not null default 'draft' check (status in ('draft','scheduled','in_progress','completed','cancelled')),
  start_at timestamptz, end_at timestamptz, duration_hours numeric(10,2) check (duration_hours is null or duration_hours >= 0), location text, meeting_url text,
  measurement_mode text not null default 'class' check (measurement_mode in ('class','participant','hour')),
  created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), cancelled_at timestamptz,
  constraint trainings_id_org_unique unique (id, organization_id),
  constraint trainings_contract_org_fk foreign key (contract_id, organization_id) references public.contracts(id, organization_id) on delete restrict,
  constraint trainings_service_org_fk foreign key (service_id, organization_id) references public.services(id, organization_id) on delete restrict,
  constraint trainings_project_org_fk foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete restrict,
  constraint trainings_instructor_org_fk foreign key (organization_id, instructor_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint trainings_dates_check check (end_at is null or start_at is null or end_at >= start_at)
);

create table if not exists public.training_classes (
  id uuid primary key default gen_random_uuid(), training_id uuid not null, organization_id uuid not null, code text not null, scheduled_at timestamptz not null, duration_hours numeric(10,2) not null check (duration_hours > 0), status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed','cancelled')), instructor_user_id uuid not null, capacity integer check (capacity is null or capacity > 0), notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint training_classes_id_org_unique unique (id, organization_id),
  constraint training_classes_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade,
  constraint training_classes_instructor_org_fk foreign key (organization_id, instructor_user_id) references public.organization_members(organization_id, user_id) on delete restrict,
  constraint training_classes_code_unique unique (organization_id, training_id, code)
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'training_classes_id_org_unique' and conrelid = 'public.training_classes'::regclass) then
    alter table public.training_classes add constraint training_classes_id_org_unique unique (id, organization_id);
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'customer_contacts_id_org_unique' and conrelid = 'public.customer_contacts'::regclass) then
    alter table public.customer_contacts add constraint customer_contacts_id_org_unique unique (id, organization_id);
  end if;
end $$;

create table if not exists public.training_participants (
  id uuid primary key default gen_random_uuid(), class_id uuid not null, organization_id uuid not null, customer_id uuid, contact_id uuid, participant_user_id uuid, name text not null, email text, attendance_status text not null default 'pending' check (attendance_status in ('pending','present','absent','excused')), attended_hours numeric(10,2) not null default 0 check (attended_hours >= 0), certificate_status text not null default 'not_applicable' check (certificate_status in ('not_applicable','pending','issued','cancelled')), notes text, created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint training_participants_id_org_unique unique (id, organization_id),
  constraint training_participants_class_org_fk foreign key (class_id, organization_id) references public.training_classes(id, organization_id) on delete cascade,
  constraint training_participants_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict,
  constraint training_participants_contact_org_fk foreign key (contact_id, organization_id) references public.customer_contacts(id, organization_id) on delete restrict,
  constraint training_participants_user_org_fk foreign key (participant_user_id, organization_id) references public.organization_members(organization_id, user_id) on delete restrict
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'training_participants_id_org_unique' and conrelid = 'public.training_participants'::regclass) then
    alter table public.training_participants add constraint training_participants_id_org_unique unique (id, organization_id);
  end if;
end $$;

create table if not exists public.training_materials (
  id uuid primary key default gen_random_uuid(), training_id uuid not null, organization_id uuid not null, title text not null, description text, resource_url text, status text not null default 'active' check (status in ('active','archived')), created_by uuid not null references auth.users(id), updated_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), constraint training_materials_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade
);

create table if not exists public.training_evidences (
  id uuid primary key default gen_random_uuid(), training_id uuid not null, class_id uuid, participant_id uuid, organization_id uuid not null, evidence_type text not null, title text not null, storage_path text, external_url text, captured_at timestamptz not null default now(), created_by uuid not null references auth.users(id), constraint training_evidences_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete cascade, constraint training_evidences_class_org_fk foreign key (class_id, organization_id) references public.training_classes(id, organization_id) on delete cascade, constraint training_evidences_participant_org_fk foreign key (participant_id, organization_id) references public.training_participants(id, organization_id) on delete cascade
);

create table if not exists public.training_certificates (
  id uuid primary key default gen_random_uuid(), participant_id uuid not null, class_id uuid not null, organization_id uuid not null, certificate_number text not null, issued_at timestamptz not null default now(), status text not null default 'issued' check (status in ('issued','cancelled')), created_by uuid not null references auth.users(id), constraint training_certificates_participant_org_fk foreign key (participant_id, organization_id) references public.training_participants(id, organization_id) on delete cascade, constraint training_certificates_class_org_fk foreign key (class_id, organization_id) references public.training_classes(id, organization_id) on delete cascade, constraint training_certificates_number_unique unique (organization_id, certificate_number)
);

create index if not exists trainings_org_status_idx on public.trainings(organization_id, status);
create index if not exists training_classes_training_date_idx on public.training_classes(organization_id, training_id, scheduled_at);
create index if not exists training_participants_class_idx on public.training_participants(organization_id, class_id, attendance_status);
create index if not exists training_materials_training_idx on public.training_materials(organization_id, training_id, status);
create index if not exists training_evidences_training_idx on public.training_evidences(organization_id, training_id, captured_at desc);

do $$ declare t text; begin
  foreach t in array array['trainings','training_classes','training_participants','training_materials','training_evidences','training_certificates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I_read_scoped on public.%I', t, t);
    execute format('create policy %I_read_scoped on public.%I for select to authenticated using (organization_id = public.active_org_id() and public.is_org_member(organization_id))', t, t);
    execute format('drop policy if exists %I_write_scoped on public.%I', t, t);
    execute format('create policy %I_write_scoped on public.%I for all to authenticated using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational''])) with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array[''admin'',''manager'',''operational'']))', t, t);
  end loop;
end $$;
