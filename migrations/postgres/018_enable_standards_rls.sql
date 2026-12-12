-- Integral One V2 — correção P0: habilitar RLS na tabela mestre de normas.
-- Não remove dados, policies ou estruturas existentes.

alter table if exists public.standards enable row level security;
