# Auditoria de migrations e tabelas

## Escopo

Auditoria estática das migrations PostgreSQL do Integral One V2 e consulta somente leitura ao projeto Supabase configurado localmente. Nenhuma instrução destrutiva foi executada.

## Resultado confirmado localmente

- Migrations PostgreSQL presentes: `001` a `012`.
- Não há `DROP`, `TRUNCATE` ou `DELETE FROM` nas migrations PostgreSQL.
- As migrations usam `IF NOT EXISTS`/verificações de catálogo em pontos relevantes.
- O runtime não importa adaptador SQLite.
- A migration `012_integrity_hardening.sql` foi adicionada sem apagar dados. Ela endurece `search_path` de funções `SECURITY DEFINER` e adiciona FKs compostas não destrutivas para relações usuário/tenant.
- `npm test`: 24 aprovados, 1 teste de login real pulado por ausência de credenciais E2E no ambiente.
- `typecheck`, `lint` e `build`: aprovados.

## Consulta remota somente leitura

Host configurado: projeto Supabase identificado pelo host não sensível configurado localmente.

Entidades que responderam HTTP 200 pela Data API: `organizations`, `organization_members`, `user_profiles`, `user_active_organizations`, `audit_events`, `leads`, `lead_activities`, `lead_transfers`, `customers` e `customer_contacts`.

Entidades que responderam HTTP 404: `service_categories`, `services`, `service_price_history`, `contracts`, `projects`, `project_tasks` e `standards`. Isso indica que as migrations correspondentes ainda não estão disponíveis nesse schema remoto, mas não permite afirmar por si só se foram omitidas, aplicadas em outro schema ou se a API está expondo uma configuração diferente.

## Correções preparadas

1. `001_foundation.sql`: `active_org_id`, `is_org_member` e `has_org_role` passam a usar `search_path = public, pg_temp`.
2. `012_integrity_hardening.sql`: repete essa proteção de forma aplicável a banco existente, revoga execução pública e concede execução apenas a `authenticated`; adiciona FKs compostas `NOT VALID` para impedir novos vínculos de responsáveis fora do tenant sem remover registros antigos.

## Não confirmado

Sem uma conexão PostgreSQL administrativa, SQL Editor funcional ou Supabase CLI/`psql`, não foi possível consultar `pg_catalog` para confirmar, no banco remoto, cada FK, índice, constraint, duplicidade, órfão, definição de policy, estado de validação das constraints ou conteúdo completo de RLS.

Também não foi possível aplicar `001`–`012` no Supabase. A aplicação possui apenas `SUPABASE_URL` e `SUPABASE_ANON_KEY`; não há `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, `psql` ou CLI `supabase`. A Data API autenticada não é um canal seguro para DDL.

## Próxima ação objetiva

Executar as migrations em uma sessão SQL autenticada no projeto Supabase correto, em ordem, começando pela migration pendente e parando no primeiro erro. Depois consultar `pg_catalog`, validar as constraints `NOT VALID`, revisar órfãos/duplicidades e executar os testes reais de isolamento.
