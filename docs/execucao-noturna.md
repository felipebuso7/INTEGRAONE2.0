# Execução noturna

## Sprint 1 — Fase 6C administrativa

- status: BLOQUEADA
- arquivos alterados: testes E2E administrativos e teste de isolamento real;
- migrations: `006_admin_membership_guards.sql` já aplicada no Supabase `IntegraOne`;
- testes: integração 6C aprovada; E2E administrativo 2/2 aprovado; typecheck, lint, build e suíte estrutural aprovados;
- bloqueios: reteste real encontrou leitura cruzada de lead pelo usuário B; a policy remota ainda precisa receber a correção 008;
- próxima tarefa: aplicar 008 no Supabase e repetir a suíte real.

## Sprint 2 — Catálogo de serviços/LPU

- status: PARCIAL
- arquivos alterados: `migrations/postgres/007_service_catalog.sql`, `src/security.js`, `src/server.js`, `tests/crm-contract.test.mjs`;
- migrations: 007 criada, não aplicada no Supabase real;
- testes: typecheck, lint, build e 22 testes estruturais aprovados; persistência real do catálogo não executada;
- bloqueios: aplicação da migration real requer confirmação operacional no SQL Editor;
- próxima tarefa: aplicar 007 e executar E2E real do catálogo.

## Sprint 3 — Regressão RLS administrativa

- status: BLOQUEADA
- arquivos alterados: `migrations/postgres/008_tenant_active_org_guards.sql`, `tests/crm-contract.test.mjs`;
- migrations: 008 criada localmente, não aplicada no Supabase real;
- testes: o teste real reproduziu leitura cruzada HTTP 200 com um lead do Tenant A; teste estrutural da correção pendente de execução final;
- bloqueios: canal autenticado do navegador não permitiu observar/usar o Supabase nesta sessão;
- próxima ação: aplicar 008 no projeto `IntegraOne` e repetir leitura, alteração, exclusão cruzada, tenant_id e HTTP 403/404.

## Auditoria das quatro últimas tarefas

- status: PARCIAL
- arquivos alterados: `migrations/postgres/009_security_audit_guards.sql`, `tests/audit-regression.test.mjs`, `docs/30-auditoria-ultimas-4-tarefas.md`;
- testes: typecheck, lint, build, suíte estrutural e consulta real básica ao Supabase aprovados; teste bilateral A/B omitido por credenciais E2E ausentes;
- bloqueios: aplicação remota das migrations 008/009 e validação real de RLS continuam pendentes;
- próxima tarefa: aplicar as migrations no projeto correto e executar o teste bilateral real antes de qualquer nova sprint funcional.

## Reauditoria obrigatória

- status: BLOQUEADA
- evidência: consulta somente leitura ao Supabase retornou HTTP 404 para `service_categories`, `services` e `service_price_history`;
- E2E: Playwright iniciou, mas os dois cenários foram pulados por credenciais E2E ausentes; nenhum resultado visual foi aprovado;
- correção aplicada: cenário E2E passa a ser marcado como skipped quando credenciais não existem, sem simular autenticação;
- pendências: aplicar 007/008/009 no projeto correto e executar fluxos reais com dois usuários.

## Sprint — Alocação de técnicos de segurança

- status: PARCIAL
- arquivos alterados: `migrations/postgres/021_professional_allocations.sql`, `src/allocations.js`, `src/security.js`, `src/server.js`, `scripts/build-supabase-package.mjs`, `tests/allocations.test.mjs`, `package.json`;
- migrations: 021 preparada localmente, não aplicada no Supabase real; depende das entidades de contratos, projetos e membros existentes;
- testes: lint, typecheck, build, 49 testes aprovados; 1 teste de login real foi pulado por credenciais E2E não configuradas; pacote de migrations gerado sem secrets;
- cobertura local: CRUD de alocação, vínculos contrato/projeto/técnico/supervisor, conflito de período, ausência, atividade, ocorrência, competência mensal, histórico, imutabilidade após fechamento e RLS declarados na migration;
- bloqueios: persistência real, RLS bilateral e teste no navegador não podem ser aprovados antes de aplicar a migration 021 e validar no Supabase; o ambiente remoto já apresentou a dependência 019 ausente;
- próxima tarefa: aplicar migrations 019, 020 e 021 no projeto Supabase correto e executar CRUD, conflito, fechamento, permissões e isolamento bilateral com sessões autenticadas.
