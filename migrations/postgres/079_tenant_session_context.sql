-- Contexto de organização por sessão de navegador.
-- Aditivo e não destrutivo: mantém user_active_organizations para compatibilidade
-- com clientes antigos, mas evita que duas abas do mesmo usuário compartilhem
-- silenciosamente a mesma organização ativa.
-- Requer 001_foundation.sql.

create table if not exists public.user_active_organization_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  last_switched_at timestamptz not null default now(),
  deactivated_at timestamptz
);

create index if not exists user_active_org_sessions_user_idx
  on public.user_active_organization_sessions(user_id, status, last_switched_at desc);
create index if not exists user_active_org_sessions_org_idx
  on public.user_active_organization_sessions(organization_id, status);

alter table public.user_active_organization_sessions enable row level security;

do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public'
      and tablename='user_active_organization_sessions'
      and policyname='active_org_sessions_self'
  ) then
    create policy active_org_sessions_self
      on public.user_active_organization_sessions
      for all to authenticated
      using (user_id=auth.uid())
      with check (
        user_id=auth.uid()
        and exists (
          select 1 from public.organization_members m
          where m.organization_id=user_active_organization_sessions.organization_id
            and m.user_id=auth.uid()
            and m.status='active'
        )
      );
  end if;
end $$;

comment on table public.user_active_organization_sessions is
  'Tenant ativo por sessão de navegador; user_active_organizations permanece como fallback de compatibilidade.';
