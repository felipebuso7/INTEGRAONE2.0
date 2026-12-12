# Reauditoria obrigatória — fundação e CRM

Data: 2026-11-17

## Evidências executadas

- `npm test`: 29 aprovados, 1 ignorado por credenciais reais não configuradas.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- `npm run supabase:health`: conexão HTTP real aprovada (`status 200`, consulta sem linhas).
- `npm run test:e2e` com credenciais somente no processo: execução concluída com `passed` em dois contextos independentes; o resultado não comprova migrations de módulos ausentes.
- `tests/phase-6c-independent.test.mjs`: ignorado por ausência de `INTEGRAL_ONE_TEST_A/B_*`.

## Estado observado no Supabase

Com consulta REST autenticada pelo projeto configurado:

- `organizations`, `organization_members`, `user_profiles`, `leads`, `lead_activities`, `customers` e `customer_contacts`: endpoint existente.
- `service_categories`, `services`, `standards`, `projects`, `project_tasks` e `contracts`: endpoint retornou `404`.

Após o reteste, `service_categories`, `services`, `service_price_history`, `teams`, `team_members`, `projects` e `project_tasks` continuam retornando `404`.

O REST confirma existência básica de tabelas, mas não substitui inspeção SQL de FKs, policies, índices e migrations aplicadas.

## Correção aplicada

Foi identificada uma divergência entre `src/security.js`/`src/server.js` e `migrations/postgres/008_tenant_active_org_guards.sql`: o perfil comercial possuía permissões de clientes e contatos no backend, mas as policies RLS locais não incluíam `commercial`.

Correção criada em `migrations/postgres/015_crm_commercial_customer_policy.sql`, alinhando leitura, criação e edição de clientes/contatos ao perfil comercial sem remover dados e mantendo `active_org_id()` e autorização por organização.

Teste específico adicionado ao contrato de CRM e aprovado. A migration ainda não foi aplicada remotamente.

## Pendências objetivas

| ID | Gravidade | Arquivo/migration | Causa | Teste faltante |
|---|---|---|---|---|
| REAUD-001 | P1 | Migrations `007`, `008`, `015` | Canal SQL administrativo indisponível; catálogo e correção RLS não confirmados no Supabase | Aplicar migrations e consultar policies/FKs no SQL Editor |
| REAUD-002 | P1 | `tests/phase-6c-independent.test.mjs` | Variáveis `INTEGRAL_ONE_TEST_A/B_*` continuam ausentes | RLS bilateral pelo teste de API dedicado |
| REAUD-003 | P1 | Supabase SQL Editor | Política do navegador bloqueia observação/uso do domínio Supabase | Confirmar aplicação das migrations e consultar policies/FKs no banco real |

## Conclusão

Não há evidência suficiente para aprovação: o E2E administrativo/CRM passou com dois contextos reais, mas as migrations 007/008/015 não puderam ser aplicadas ou confirmadas e as tabelas LPU/projetos continuam ausentes no Supabase. O teste bilateral dedicado de API permanece sem as variáveis esperadas.
