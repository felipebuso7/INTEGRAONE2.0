# Validação do Portal do Cliente

## Confirmado

- Login do portal usa Supabase Auth real e cookie HttpOnly.
- O cookie foi corrigido para `Path=/`, cobrindo `/portal` e `/api/portal`.
- O backend deriva organização e membro pelo token autenticado; não aceita `tenant_id` do cliente.
- A e B foram autenticados em contextos Playwright independentes.
- A sessão persistiu após recarregar; logout removeu o acesso e a sessão seguinte retornou 401.
- A sessão de A foi configurada como `manager` e a de B como `operational` em registros reais de teste.
- Projetos autorizados, comentários, envio de evidência e bloqueio de projeto de outra organização foram exercitados contra o Supabase real.
- O backend foi corrigido para usar `project_tasks.responsible_user_id`, conforme a tabela real.
- Perfil `viewer` não pode alterar tarefas, enviar evidências ou comentários.
- Download de documento no portal gera URL assinada com expiração de 300 segundos.

## Correções locais

- `src/server.js`: cookie do portal cobre a página e as APIs.
- `src/portal.js`: validação consistente projeto/tarefa, regra de edição do viewer, download protegido, listagem de evidências e decisão de aprovação/contestação.
- `src/portal-ui.js`: loading, estados vazios, feedback, escaping de conteúdo, seleção de projeto, ação de tarefa e download.
- `migrations/postgres/026_customer_portal_storage_versions.sql`: policy de leitura de versões e Storage para membros do portal, sem apagar tabelas ou dados.

## Limitações reais

- O ambiente possui duas identidades E2E reais, não três. Não foi inventada uma identidade para o perfil `viewer`.
- A migration 026 precisa ser aplicada no Supabase antes de validar download por cliente externo que não seja membro interno da organização. A aplicação remota não foi simulada.
- A validação completa de documentos client-visible, aprovação/contestação de medição e perfil viewer permanece pendente até existir uma identidade/associação real correspondente e a migration 026 ser confirmada no banco remoto.

## Testes executados

- `npm run lint` — passou.
- `npm run typecheck` — passou.
- `npm run build` — passou.
- `npm test` — 60 passaram, 1 teste de login real foi ignorado por credenciais específicas ausentes.
- `npm run test:e2e -- tests/e2e/portal-real.spec.mjs` — passou com duas sessões reais, após correções.
