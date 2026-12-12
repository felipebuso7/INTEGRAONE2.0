# Integral One V2 — Migrations aplicadas

## Estado remoto

As tabelas correspondentes às migrations `001_foundation.sql` a `006_admin_membership_guards.sql` foram confirmadas por consultas REST somente leitura no projeto configurado `ovqjsrtjfonacmegjpzp` nesta revalidação. A aplicação individual de cada arquivo não foi reconstituída pelo SQL Editor nesta execução.

Resultado observado: `Success. No rows returned`.

Consulta estrutural posterior confirmou:

- fundação, CRM, clientes e contatos responderam pelo Data API;
- `service_categories`, `services` e `service_price_history` retornaram HTTP 404;
- migrations `007` a `021` não podem ser consideradas aplicadas com a evidência disponível;
- não há `DATABASE_URL`, `DIRECT_URL`, `psql` ou Supabase CLI disponível para aplicar DDL.

## Migrations preparadas

- `migrations/postgres/001_foundation.sql` — fundação, organizações, membros, auditoria e RLS.
- `migrations/postgres/002_crm.sql` — leads, atividades, transferências, índices, constraints e RLS CRM.
- `migrations/postgres/003_customer_conversion.sql` — clientes e conversão atômica.
- `migrations/postgres/004_customer_contacts.sql` — contatos.
- `migrations/postgres/005_admin_profiles.sql` — perfis administrativos.
- `migrations/postgres/006_admin_membership_guards.sql` — guards de associação.
- `migrations/postgres/007_service_catalog.sql` a `migrations/postgres/023_documents_ged.sql` — pendentes de confirmação/aplicação remota; pacote manual em `supabase_pending_migrations.sql`.

## Reconciliação de numeração

- `019_service_execution_models.sql` é a migration de modelos de execução.
- `020_trainings.sql` é a migration de treinamentos.
- `021_professional_allocations.sql` é a migration de alocação profissional.

Não existe migration local `021` de treinamentos. Qualquer documentação que atribua esse conteúdo à 021 está incorreta e deve usar 020.

## Comando reproduzível, com credencial segura

```powershell
$env:DATABASE_URL = '<configurar em secret manager ou sessão segura>'
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/001_foundation.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/002_crm.sql
# Para as pendentes, revisar e executar `supabase_pending_migrations.sql` uma migration por vez.
```

O comando acima exige uma `DATABASE_URL` segura e não deve ser executado em produção sem revisar o SQL e confirmar o projeto. A aplicação local ainda não possui uma `DATABASE_URL` configurada.
