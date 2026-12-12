-- Progresso individual de orientação do produto.
-- Migration aditiva, reexecutável e sem remoção de dados.
create table if not exists public.user_onboarding_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  checklist jsonb not null default '{}'::jsonb,
  dismissed boolean not null default false,
  tours jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_onboarding_progress enable row level security;

drop policy if exists user_onboarding_progress_self_read on public.user_onboarding_progress;
create policy user_onboarding_progress_self_read on public.user_onboarding_progress
  for select to authenticated using (user_id = auth.uid());

drop policy if exists user_onboarding_progress_self_insert on public.user_onboarding_progress;
create policy user_onboarding_progress_self_insert on public.user_onboarding_progress
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists user_onboarding_progress_self_update on public.user_onboarding_progress;
create policy user_onboarding_progress_self_update on public.user_onboarding_progress
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create index if not exists user_onboarding_progress_updated_idx
  on public.user_onboarding_progress(updated_at desc);
