-- Perguntas, evidências, não conformidades e planos de ação da implantação.
-- Aditiva, tenant-scoped e sem remoção de dados existentes.

create table if not exists public.implementation_questions (
  id uuid primary key default gen_random_uuid(),
  implementation_id uuid not null,
  organization_id uuid not null,
  item_id uuid not null,
  question text not null check (length(trim(question)) >= 2),
  guidance text,
  answer text,
  responsible_user_id uuid,
  status text not null default 'not_started' check (status in ('not_started','in_progress','awaiting_evidence','in_review','needs_correction','approved','completed','blocked')),
  answered_by uuid references auth.users(id),
  answered_at timestamptz,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint implementation_questions_impl_fk foreign key (implementation_id, organization_id)
    references public.implementations(id, organization_id) on delete cascade,
  constraint implementation_questions_item_fk foreign key (item_id) references public.implementation_items(id) on delete cascade,
  constraint implementation_questions_responsible_fk foreign key (organization_id, responsible_user_id)
    references public.organization_members(organization_id, user_id) on delete restrict
);
create index if not exists implementation_questions_item_idx
  on public.implementation_questions(organization_id, implementation_id, item_id, status);

alter table public.implementation_evidence
  add column if not exists question_id uuid,
  add column if not exists description text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_evidence_question_fk') then
    alter table public.implementation_evidence add constraint implementation_evidence_question_fk
      foreign key (question_id) references public.implementation_questions(id) on delete restrict;
  end if;
end $$;

alter table public.implementation_nonconformities
  add column if not exists corrective_action text,
  add column if not exists approval_status text not null default 'pending';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_nonconformities_approval_status_check') then
    alter table public.implementation_nonconformities add constraint implementation_nonconformities_approval_status_check
      check (approval_status in ('pending','approved','rejected'));
  end if;
end $$;

alter table public.implementation_action_plans
  add column if not exists expected_evidence text,
  add column if not exists priority text not null default 'normal',
  add column if not exists approval_status text not null default 'pending';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'implementation_action_plans_priority_check') then
    alter table public.implementation_action_plans add constraint implementation_action_plans_priority_check
      check (priority in ('low','normal','high','urgent'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_action_plans_approval_status_check') then
    alter table public.implementation_action_plans add constraint implementation_action_plans_approval_status_check
      check (approval_status in ('pending','approved','rejected'));
  end if;
end $$;

alter table public.implementation_questions enable row level security;
do $$ begin
  drop policy if exists implementation_questions_read_scoped on public.implementation_questions;
  create policy implementation_questions_read_scoped on public.implementation_questions for select to authenticated
    using (organization_id = public.active_org_id() and public.is_org_member(organization_id));
  drop policy if exists implementation_questions_write_scoped on public.implementation_questions;
  create policy implementation_questions_write_scoped on public.implementation_questions for all to authenticated
    using (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']))
    with check (organization_id = public.active_org_id() and public.has_org_role(organization_id, array['admin','manager','operational']));
end $$;

create index if not exists implementation_evidence_question_idx
  on public.implementation_evidence(organization_id, implementation_id, question_id, status);

