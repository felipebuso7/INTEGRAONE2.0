# Status de implementação — GIntegral

Atualizado em 2026-11-19.

## Problemas identificados

- A composição final podia materializar a seção de Clientes sem listener de navegação.
- A navegação global podia inserir o favorito como botão dentro de outro botão.
- O script visual do Dashboard continha uma atribuição opcional inválida.
- A validação remota continua limitada por migrations ausentes e por fixtures de tenant incompletas.

## Alterações implementadas

- Navegação delegada e estável para Leads, Clientes e Contratos.
- Criação segura da listagem de Clientes quando a seção não estiver presente na composição final.
- Listagem real de Clientes via `GET /api/crm/customers`, com carregamento, vazio, erro, busca, atualização e visualização.
- Favoritos da navegação renderizados como controles irmãos, sem botões aninhados.
- Atualização de texto do Dashboard protegida contra elementos ausentes.
- E2E permanente cobrindo login, presença dos módulos comerciais, item ativo e ausência de controles aninhados.

## Arquivos modificados

- `src/server.js`
- `tests/e2e/commercial-navigation.spec.mjs`
- `docs/design/PROGRESSO.md`

## Testes executados

- `npm test`: 82/82 aprovados, nenhum ignorado.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- E2E CRM, contratos e LPU: 3/3 aprovados.
- E2E de navegação comercial: aprovado em execução final.
- Evidências visuais: `docs/design/final/navigation/leads-1440.png`, `customers-1440.png` e `contracts-1440.png`.
- Regressão responsiva: viewport 390px aprovado sem overflow horizontal; evidência em `docs/design/final/navigation/commercial-390.png`.
- `npm run db:status`: executado; confirmou pendências remotas, sem declarar aplicação de migration.

## Pendências

- Migrations 029 e 032 ainda não estão confirmadas no Supabase remoto; as quatro tabelas operacionais continuam ausentes.
- Storage privado e RLS remoto não foram verificáveis pelo mecanismo disponível nesta execução.
- Tenant A/B e identidades independentes de todos os perfis ainda não estão comprovados.
- A Agenda ainda registra ausência remota de `calendar_agendas`.
- A publicação/homologação não foi executada.

## Avanço desta execução

- A navegação comercial recebeu nova janela de reativação após o clique para absorver a sincronização assíncrona de permissões sem alterar o conjunto de permissões autorizado.
- O teste de navegação passou novamente com desktop e mobile.
- Lint, typecheck e build passaram após a alteração.

## Próxima ação objetiva

Aplicar as migrations pendentes no projeto Supabase correto e repetir a validação com dois tenants e usuários independentes. Essa ação exige acesso autenticado ao ambiente remoto; não é substituída por teste local.

## Correção definitiva do login sobreposto ao Dashboard — 2026-11-19

- **Causa raiz confirmada:** o adaptador responsivo legado `loginScriptWireframe` continuava reaplicando `display:grid`/`display:flex` durante a janela de autenticação. Depois que o Dashboard era autenticado, esse intervalo podia tornar `#auth` visível novamente por um frame. A proteção de rota também precisava manter o login fora da renderização no primeiro paint.
- **Correção aplicada:** o adaptador agora encerra sem alterar estilos quando `body.dataset.authState` é `authenticated`; o `AuthGate` continua sendo a fonte única de visibilidade e o HTML da rota protegida inicia com `auth-shell route-protected`. Não houve alteração de autenticação, sessão, Supabase, RLS, permissões ou APIs.
- **Arquivo de código:** `src/server.js`.
- **Teste permanente:** `tests/e2e/visual-bugfix.spec.mjs` verifica card de login não esticado, centralização, ausência de login em todos os frames amostrados durante `/dashboard`, ausência de violações axe críticas/sérias e espaçamento mínimo de 4px entre itens da sidebar.
- **Evidências:** `docs/design/bugfix/after-login-1440.png`, `after-login-390.png`, `after-dashboard-1440.png`, `after-dashboard-390.png`, `after-sidebar-1440.png` e `after-sidebar-390.png`.
- **Validação final:** `npm test` 82/82; lint aprovado; typecheck aprovado; build aprovado; E2E visual 6/6 em três repetições e 20/20 na matriz de repetição; E2E comercial 1/1. A cobertura móvel foi reforçada com captura e verificação de login/dashboard em 390px.
- **Pendências externas não mascaradas:** 401 transitório da consulta inicial de sessão, migrations/tabelas remotas ainda não confirmadas, Storage/RLS remoto não comprovados e ausência de tenants/identidades independentes para homologação bilateral.

## Limpeza visual da navegação — 2026-11-19

- Removido visualmente o topbar secundário legado `.io-phase1-topbar`, que duplicava o cabeçalho principal e deixava uma faixa vazia/concorrente no topo das telas.
- Removidos da experiência os controles de estrela/favoritos sem ação necessária; eles não aparecem nem recebem interação.
- Arquivos alterados: `src/components/ui/phase1.js`, `src/server.js`, `tests/e2e/commercial-navigation.spec.mjs`, `tests/e2e/visual-bugfix.spec.mjs`.
- Evidência: `docs/design/bugfix/after-navigation-cleanup-1440.png` e screenshots atualizados da regressão visual.
- Validação: navegação comercial 1/1; regressão visual 2/2; lint, typecheck e build aprovados.
### Correção de formulários comerciais — 2026-11-19

- Corrigido o normalizador global em `src/components/ui/phase2.js`: campos já dentro de um `label` agora são reconhecidos pelo ancestral e não recebem um segundo rótulo técnico em inglês.
- A validação de leads foi protegida contra valores monetários inválidos no cálculo da listagem, evitando qualquer renderização de `NaN`.
- Evidência: `docs/design/bugfix/contracts-after-1440.png` e `docs/design/bugfix/leads-after-1440.png`.
- Proteção E2E: `tests/e2e/commercial-navigation.spec.mjs` verifica zero labels aninhados, ausência dos rótulos técnicos e ausência de `NaN` no formulário de lead.
- Validação: teste E2E comercial passou (1/1); suíte unitária passou (82/82); lint, typecheck e build passaram.
### Correção do vínculo cliente–contrato — 2026-11-19

- **Causa confirmada:** a tela carregava clientes sem estado explícito de carregamento/erro/vazio e não permitia pesquisa; o backend aceitava qualquer cliente não arquivado, embora o contrato devesse usar cliente ativo.
- **Frontend:** `src/contracts-ui-fix.js` adiciona carregamento real via `/api/crm/customers?status=active`, busca por nome/CNPJ, estados distintos, atalho autorizado para Clientes e persistência do ID no `select` original.
- **Backend:** `src/contracts.js` valida novamente o cliente ativo e pertencente à organização antes da RPC `create_contract_with_items`/`update_contract_with_items`.
- **Integração:** `src/server.js` injeta o comportamento e os estilos do seletor sem alterar autenticação, RPC, RLS ou modelo de dados.
- **Evidência visual:** `docs/design/contract-client-selector-1440.png` mostra clientes ativos reais, busca e serviços LPU carregados.
- **Evidência funcional:** `tests/e2e/contracts-crud.spec.mjs` passou com criação, cálculo, reabertura, edição, histórico e isolamento; `tests/e2e/commercial-navigation.spec.mjs` passou com a tela de contratos; `tests/contracts.test.mjs` passou com validação de cliente ativo e estados do seletor.
- **Registros temporários de uma tentativa E2E interrompida foram arquivados, não excluídos.**
