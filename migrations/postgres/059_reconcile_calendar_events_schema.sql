-- Reconcilia a tabela histórica da Agenda com os vínculos introduzidos nas
-- migrations 036, 057 e 058. Somente operações aditivas e reexecutáveis.

alter table public.calendar_events
  add column if not exists client_id uuid,
  add column if not exists contract_id uuid,
  add column if not exists service_id uuid,
  add column if not exists project_id uuid,
  add column if not exists task_id uuid,
  add column if not exists responsible_user_id uuid,
  add column if not exists timezone text not null default 'America/Sao_Paulo',
  add column if not exists location text,
  add column if not exists meeting_url text,
  add column if not exists priority text not null default 'normal',
  add column if not exists status text not null default 'scheduled',
  add column if not exists reminder_minutes integer,
  add column if not exists recurrence_rule text,
  add column if not exists recurrence_until timestamptz,
  add column if not exists recurrence_parent_id uuid,
  add column if not exists notes text,
  add column if not exists result text,
  add column if not exists evidence_url text,
  add column if not exists created_by uuid,
  add column if not exists updated_by uuid,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists archived_at timestamptz,
  add column if not exists all_day boolean not null default false,
  add column if not exists color text not null default 'pavao',
  add column if not exists agenda_id uuid,
  add column if not exists description text,
  add column if not exists lead_id uuid,
  add column if not exists implementation_id uuid,
  add column if not exists training_id uuid,
  add column if not exists allocation_id uuid,
  add column if not exists workplace_name text,
  add column if not exists department_name text,
  add column if not exists origin text,
  add column if not exists visibility_scope text not null default 'internal',
  add column if not exists rite_type text,
  add column if not exists rite_status text not null default 'planned',
  add column if not exists completed_at timestamptz,
  add column if not exists completed_by uuid,
  add column if not exists completion_notes text,
  add column if not exists implementation_task_id uuid;

create index if not exists calendar_events_org_client_reconcile_idx
  on public.calendar_events(organization_id, client_id, starts_at);

create index if not exists calendar_events_org_responsible_reconcile_idx
  on public.calendar_events(organization_id, responsible_user_id, starts_at);

comment on table public.calendar_events is
  'Eventos persistidos da Agenda; esta migration reconcilia instalações históricas sem remover dados.';
