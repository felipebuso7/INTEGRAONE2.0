# Progresso — migração Material 3 / Workspace

Atualizado em 2026-11-19.

## Fase 0 — reconhecimento

- **Em andamento.** O projeto usa Node.js, HTML gerado no servidor e scripts de UI sem framework React.
- **Confirmado:** tokens globais já existem em `src/components/ui/phase1.js`; o fluxo de Leads usa listagem, filtros, paginação e drawer.
- **Pendente:** capturar a linha de base completa de todas as telas nas dimensões 1440, 1024 e 390.

## Fase 1 — fundação M3

- **Em andamento.** Adicionados papéis de cor M3, superfícies, estados semânticos, movimento e forma no token global.
- **Em andamento.** Material Symbols Outlined foi incluído como fonte de ícones.
- **Pendente:** aplicar os papéis aos componentes de forma sistemática e remover estilos legados sem regressão.

## Fase 5 — Agenda

- **Implementado localmente.** A camada visual agora possui barra de período, Hoje/anterior/próximo, mini-calendário, filtros, indicadores, visões Dia/Semana/Mês/Agenda, grade horária, criação por drawer, detalhes/edição, estados de carregamento/vazio/erro e atalhos `c`, `t`, `d`, `w`, `m` e `Esc`.
- **Preservado:** endpoints existentes `/api/agenda/events`, edição, histórico, vínculos, tenant e RLS não foram alterados.
- **Evidência visual:** `docs/design/after-google/agenda-1440.png`, `agenda-1024.png`, `agenda-390.png` e `agenda-drawer-1440.png`.
- **Validação de navegador:** Agenda ativa após autenticação, quatro visões visíveis, drawer abre sob demanda com foco no título e `scrollWidth === innerWidth` em 1440px e 390px.
- **Pendente:** drag-and-drop, redimensionamento e recorrência avançada ainda não foram implementados; dependem de uma decisão de produto sobre o contrato de interação e de validação com dados remotos reais.
- **Bloqueio técnico conhecido:** a confirmação remota completa continua dependente de sessão autenticada e aplicação da migration 032; a implementação reutiliza os endpoints existentes antes de alterar o esquema.

### A1 — estrutura, dados e painel esquerdo

- **Implementado localmente:** migration aditiva `migrations/postgres/036_agenda_workspace.sql`, entidade `calendar_agendas`, campos `all_day`, `color` e `agenda_id`, filtros por agenda, endpoints de agendas e arquivamento lógico de eventos.
- **Implementado na interface:** mini-calendário navegável, agendas visíveis/ocultáveis, botão de recolhimento, seletor de visão em dropdown, rota de histórico por visão/data (`/agenda/{visão}/{aaaa}/{mm}/{dd}`), paleta de cores tokenizada no schema e layout responsivo.
- **Evidências:** screenshots em `docs/design/after-google/agenda-a1/` nas dimensões 1440, 1024 e 390px; teste capturou `agenda=true`, dropdown e recolhimento presentes, sem overflow horizontal.
- **Validação de código:** lint, typecheck, build, testes de Agenda (3/3) e testes de segurança de migrations (3/3) aprovados.
- **Pendente remoto:** `npm run db:migrate` confirmou `032` e `036` pendentes; `/api/agenda/calendars` retorna 404 porque `calendar_agendas` ainda não existe no schema remoto. Sem essa aplicação não é possível comprovar carregamento de agendas persistidas no ambiente remoto.

### A2 — visões de calendário

- **Implementado localmente:** renderização das visões Dia e Semana com grade horária, faixa de dia inteiro, círculo do dia atual, linha do horário atual, eventos multi-dia e eventos sobrepostos em colunas sem duplicação por hora; visão Mês em grade 6x7 com dias externos, chips e indicação `+N mais`; visão Ano com 12 mini-calendários e marcação de dias com eventos; visão Agenda agrupada por data.
- **Implementado na interface:** seleção de visão preservada na rota `/agenda/{visão}/{aaaa}/{mm}/{dd}`, navegação por período, paleta de evento, estado de carregamento/vazio/erro, rolagem interna da grade e ajuste mobile para a grade mensal.
- **Evidência visual:** capturas locais em `docs/design/after-google/agenda-a2/` com sufixo `-v2.png`, nas dimensões 1440, 1024 e 390px para `day`, `week`, `month`, `year` e `list`. A captura de referência `force-check.png` confirma shell + grade da Agenda visíveis juntos.
- **Validação de código:** `npm run typecheck`, `npm run lint`, `npm run build` e 8 testes direcionados aprovados (`agenda-a2`, `agenda`, `migrations-safety`).
- **Validação de navegador:** eventos persistidos foram renderizados nas cinco visões; as capturas registraram `horizontal=false` em 1440, 1024 e 390px. Dados existentes incluem muitos eventos e permitiram verificar sobreposição, dia inteiro e densidade.
- **Pendente:** axe-core não está instalado no projeto (`@axe-core/playwright` e `axe-core` ausentes), portanto a auditoria automatizada WCAG não foi executada; a verificação realizada foi estrutural (controles nomeados, presença das visões, foco/rotas e overflow).
- **Bloqueio remoto mantido:** `npm run db:status` confirmou `029` e `032` pendentes (as quatro tabelas operacionais continuam ausentes) e `036` não aplicada; o servidor registrou 404 em `public.calendar_agendas`. A Agenda continua sem comprovação remota de agendas persistidas até aplicar `032_safe_operational_services.sql` e `036_agenda_workspace.sql` no Supabase correto.

### A3 — interações de evento

- **Implementado localmente:** criação rápida por botão, clique em faixa horária e arrasto de faixa; rascunho otimista destacado; edição lateral completa com dia inteiro, fuso, recorrência, cor, lembrete e descrição; detalhe contextual com editar, duplicar e excluir; movimentação por arrasto com intervalo de 15 minutos; redimensionamento superior/inferior; conflito não bloqueante; exclusão lógica com snackbar de desfazer; fechamento por clique externo/Esc; confirmação para série; reversão da atualização otimista quando a API falha.
- **Backend aditivo:** `PATCH /api/agenda/events/:id/full`, `POST /api/agenda/events/:id/duplicate` e `POST /api/agenda/events/:id/restore`, todos derivados da sessão/organização ativa e protegidos por `agenda.manage`, com histórico.
- **Evidência visual:** `docs/design/after-google/agenda-a3/direct-quick.png` e `direct-full-edit.png`; vídeo Playwright em `docs/design/after-google/agenda-a3/`; a captura do quick-create mostra foco no título, período e agenda, e a captura do editor mostra recorrência, fuso, cor, lembrete e ações fixas.
- **Validação de código:** parser da UI, typecheck, lint, build e 12 testes direcionados A2/A3/migrations aprovados; E2E remoto existente `tests/e2e/agenda-real.spec.mjs` aprovado (`1 passed`, cerca de 1 minuto).
- **Validação de navegador:** login real com credencial E2E, navegação para `/agenda/week/2026/11/19`, grade com eventos persistidos, criação/edição de overlays em viewport 1440px, vídeo Playwright e captura mobile gerados. O script retornou `quickPopover=true`, `fullEditor=true`, `escapeClosed=true`; a seção recebeu reforço de visibilidade durante a inicialização para evitar reocultação tardia pelo carregador global.
- **E2E A3:** `E2E_BASE_URL=http://127.0.0.1:3001 npm run test:e2e -- tests/e2e/agenda-a3-interactions.spec.mjs --reporter=line` aprovado (`1 passed`, 24,2s), exercitando clique real no botão, foco, “Mais opções” e Escape. O E2E de Agenda real existente também passou (`1 passed`, cerca de 1 minuto).
- **Falhas encontradas e corrigidas:** os overlays A3 permaneciam com `display:none` mesmo após remover `hidden` por uma regra global; agora a abertura define `display:block` e o fechamento restaura `display:none`. O formulário usava propriedades nomeadas não confiáveis (`form.startsAt` etc.); foi corrigido para `form.elements.*`. O rascunho/erro agora altera o estado local e reverte sem afirmar persistência.
- **Pendente remoto:** `calendar_agendas` continua ausente; `/api/agenda/calendars` retorna 503/404 no ambiente remoto. Isso impede validar agendas persistidas, seleção de agenda e o campo `agenda_id` remotamente. A ação externa continua sendo aplicar, no Supabase correto, `032_safe_operational_services.sql` e `036_agenda_workspace.sql` e confirmar RLS/policies.
- **Pendente de ferramenta:** axe-core não está instalado (`@axe-core/playwright`/`axe-core` ausentes); a validação automatizada de acessibilidade não foi declarada como aprovada. Também permanece um 401 transitório de `/api/auth/session` no carregamento inicial e o erro de console legado `Cannot set properties of null (setting 'textContent')`, fora do escopo de backend A3, que requer correção própria antes de homologação final.

## Evidências

- Validações anteriores de Leads: listagem inicial sem drawer aberto, botão `Criar novo lead`, abertura e cancelamento do drawer; lint/typecheck/build aprovados.
- Referência oficial consultada: papéis de cor tokenizados, pares `on-*` e superfícies hierárquicas do Material 3.

## Validação desta execução

- **Lint:** aprovado.
- **Typecheck:** aprovado (56 arquivos).
- **Build:** aprovado.
- **Agenda:** testes específicos anteriores 3/3; nesta execução, testes direcionados 8/8; lint/typecheck/build aprovados após a remodelação visual.
- **Testes automatizados:** 81 aprovados de 82; 1 reprovado em `tests/phase-6c-independent.test.mjs` porque os fixtures remotos A/B retornam o mesmo `organization_id` (`ff75626f-3b6b-42ff-8420-9aa006320639`).
- **Screenshots baseline:** 63 capturas em `docs/design/before-google/`.
- **Bloqueio externo:** criar/associar Tenant B e usuários independentes no ambiente remoto de homologação; não é seguro inventar credenciais ou alterar produção localmente.

## A4 — acabamento e validação final da Agenda

- **Implementado:** atalhos `c`, `t`, `d`, `w`, `m`, `y`, `a`, `j`, `k`, setas, `/`, `Esc` e `?`, sem disparo dentro de campos editáveis; ajuda acessível; busca com resultados navegáveis; configurações de densidade, fins de semana, formato de hora, primeiro dia da semana, fuso e feriados; visão de três dias; FAB no mobile; navegação por gesto; bottom sheets para ajuda/configurações; estados offline e mensagens em português.
- **Correção adicional:** a camada de autenticação mantinha `display:flex!important` mesmo oculta e cobria a Agenda no mobile. A4 passou a sincronizar a visibilidade real de `#auth` e `#agenda` após autenticação e redimensionamento.
- **Evidências:** screenshots em `docs/design/final/agenda/` para Dia, Semana, Mês, Ano, Agenda e 3 dias nos breakpoints 1440, 1024, 768 e 390px; `result.json` registra `horizontal=false` em 21 capturas, atalhos de ajuda/busca/configuração/FAB funcionando e axe sem violações críticas ou sérias.
- **Validação:** parser da UI, typecheck, lint, build e 15 testes direcionados aprovados; E2E A3 aprovado (`1 passed`, 24,4s); captura Playwright A4 concluída; validação direta confirmou `?` abre ajuda e `/` move o foco para a busca.
- **Acessibilidade:** axe encontrou apenas `heading-order` de impacto moderado em algumas composições desktop/1024; não foram encontradas violações críticas ou sérias. A correção estrutural desse heading legado permanece recomendada antes da homologação final.
- **Pendências externas:** `/api/agenda/calendars` continua retornando 503/404 porque `calendar_agendas` não existe no Supabase remoto; o servidor também registra 401 transitório em `/api/auth/session`. A4 não inventou agendas/feriados nem alterou RLS. Aplicar e confirmar as migrations remotas 032/036 e revisar o 401 são necessários para declarar a Agenda pronta para produção.

## Navegação global — conclusão local com pendências de ambiente

- **Implementado:** paleta `Ctrl/Cmd+K`, busca global ligada aos mesmos resultados, páginas/ações/registros agrupados, recentes, favoritos, breadcrumbs, retorno ao contexto, links profundos e atalhos `g+l`, `g+c`, `g+a`, `n`, `/`, `Esc` e `?`.
- **Correção aplicada:** normalização de rótulos da sidebar para português e redução do overflow do topbar em 390px; o papel técnico deixou de ser exposto no texto renderizado.
- **Evidências:** `docs/design/final/navigation/palette-1440.png`, `palette-mobile-390.png`, `result.json` e `measurements.json`.
- **Validação local:** comando, `g+l`, busca de registro real, favoritos, rótulos em português, overflow desktop/mobile e foco da paleta passaram. Axe não encontrou violações críticas/sérias após a correção; permaneceu apenas `heading-order`/`landmark-no-duplicate-banner` moderado em composições legadas, sem impacto crítico ou sério.
- **Qualidade:** parser, `npm run typecheck`, `npm run lint` e `npm run build` aprovados nesta execução.
- **Pendências objetivas:** 503/404 remoto de `calendar_agendas`, 401 transitório de sessão inicial, ausência de sessões independentes para todos os papéis e ações contextuais que dependem de registro aberto. Não foram usados mocks nem fallbacks.

## Bugfix visual — login, transição e sidebar

- **Bug 1 corrigido:** o formulário de login recebia `align-self:end`, `grid-template-rows: 1fr auto` e dimensões inline do adaptador `loginScriptWireframe`, fazendo o card ocupar a altura da viewport. A correção foi aplicada na origem em `src/server.js` (`loginScriptWireframeFixed`) e nos tokens/estilos de `src/components/ui/phase1.js`: o contêiner usa `100dvh`, o formulário usa `height:auto`, `min-height:0`, `flex:0 0 auto` e alinhamento central.
- **Bug 2 corrigido:** em rotas protegidas, o HTML inicial ainda deixava `#auth` visível até a confirmação da sessão. `phase1AuthTransitionScript` e `phase1LoginBugFixStyle` agora mantêm o estado inicial neutro e ocultam o login enquanto a rota protegida aguarda autenticação; a tela só é revelada após falha de sessão ou permanece ocultada quando o app é autenticado. O E2E coleta quadros de 50 ms e não encontrou login visível em `/dashboard`.
- **Bug 3 corrigido:** a sidebar tinha `nav` herdando o `display:grid` legado em telas pequenas e favoritos aninhados dentro dos botões, causando itens colados/colunas quebradas e violações de acessibilidade. `phase1NavigationBugFixStyle` força a navegação em coluna com `gap: var(--io-space-1)`, `min-height:44px`, foco visível e grupos consistentes; `safeGlobalNavigationScript` transforma o favorito em irmão do item, dentro de `.io-nav-item`, eliminando controles aninhados.
- **Evidência visual:** `docs/design/bugfix/before-login-1440.png`, `before-login-390.png`, `after-login-1440.png`, `after-login-390.png`, `after-dashboard-1440.png`, `after-sidebar-1440.png` e `after-sidebar-390.png`.
- **Teste permanente:** `tests/e2e/visual-bugfix.spec.mjs` cobre card não esticado/centralizado, axe sem violações críticas/sérias nas telas tocadas, transição sem frame de login visível e espaçamento consecutivo da sidebar em desktop/mobile.
- **Validação executada:** `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` (82/82) e E2E visual (2/2) aprovados localmente. A medição final confirmou card desktop 482px de altura em viewport 900px, centralizado; mobile 458px em viewport 844px, sem overflow horizontal.
- **Pendente externo:** o ambiente remoto ainda registra 404/503 de `calendar_agendas`, 401 transitório de sessão inicial e não comprova a migration de onboarding 037. Isso não foi mascarado nem alterado nesta correção visual.

### Revalidação após regressão do adaptador responsivo

- **Regressão reproduzida:** em uma execução isolada, o `#auth` reapareceu por um frame no `/dashboard`, embora o Dashboard já estivesse visível. A causa foi o intervalo do adaptador responsivo legado reaplicando `display` após a autenticação.
- **Correção na origem:** `src/server.js` agora faz o adaptador respeitar `body.dataset.authState === "authenticated"` e não reaplicar o layout do login; a rota protegida permanece com `auth-shell route-protected` no HTML inicial.
- **Proteção automatizada:** `tests/e2e/visual-bugfix.spec.mjs`.
- **Resultado:** E2E visual 6/6 em três repetições; E2E comercial 1/1; `npm test` 82/82; lint, typecheck e build aprovados.
- **Screenshots atualizados:** `docs/design/bugfix/after-login-1440.png`, `after-login-390.png`, `after-dashboard-1440.png`, `after-dashboard-390.png`, `after-sidebar-1440.png`, `after-sidebar-390.png`.
- **Cobertura repetida:** a matriz `--repeat-each=10` executou 20 testes visuais, todos aprovados; o teste móvel aguarda a estabilização do resize antes de medir overflow.
- **Pendências externas:** permanecem 401 transitório de `/api/auth/session`, migrations/Storage/RLS remotos não confirmados e ausência de tenants/identidades independentes para validação bilateral. Essas pendências impedem declarar homologação remota, mas não reprovam a correção local do bug visual.

### Limpeza visual solicitada — faixa duplicada e estrela da navegação

- **Corrigido:** o topbar secundário `.io-phase1-topbar` foi ocultado na origem para evitar duplicidade com o cabeçalho principal.
- **Corrigido:** controles de estrela/favoritos sem função visível foram removidos da experiência por regra global e não ficam mais clicáveis.
- **Proteção:** E2E comercial verifica ausência de estrelas visíveis e de topbar secundário; E2E visual continua verificando sidebar, login e transição.
- **Resultado:** navegação comercial 1/1 e regressão visual 2/2 aprovadas; lint, typecheck e build aprovados.
- **Evidência:** `docs/design/bugfix/after-navigation-cleanup-1440.png`.
## Auditoria de prontidão GINTEGRAL — 2026-11-19

### Feito

- Inventário local de stack, rotas, migrations, testes e variáveis executado.
- `npm run env:check`, `npm run lint`, `npm run typecheck`, `npm run build` e `npm test` aprovados; a suíte local informou 82/82 testes sem ignorados.
- Regressão visual permanente `tests/e2e/visual-bugfix.spec.mjs` revalidada após correção de transição: 2/2 passou.
- Regressão de breadcrumb duplicado corrigida na origem: o breadcrumb agora usa `Início`, evitando dois textos exatos `Integral One` no shell.
- Corrigida corrida do Dashboard: a montagem do painel não remove mais `#overviewContext` enquanto o carregamento assíncrono tenta atualizar seus nós; os seletores de contexto também são tolerantes à ausência do elemento.
- Documentos de prontidão criados: `docs/gintegral-auditoria-prontidao.md`, `docs/gintegral-matriz-funcionalidades.md` e `docs/gintegral-roteiro-homologacao.md`.

### Em andamento / pendente

- A suíte E2E completa foi reexecutada após as correções, sem ignorar testes: 5/15 passaram e 10 falharam. Falhas reproduzidas e detalhadas no relatório de prontidão; incluem 503 remoto, contratos de teste legados e a interação A3.
- Após a correção do Dashboard, a suíte local passou a 81/82: o único erro é o teste de isolamento 6C, pois o ambiente remoto reutiliza o mesmo `organization_id` para A/B.
- Projetos, agenda e medições ainda retornam HTTP 503 em fluxos E2E por dependências remotas/migrations não confirmadas.
- Migrations 029/032 e Storage/RLS não foram confirmadas remotamente nesta execução; não há CLI, `psql`, `DATABASE_URL` ou sessão administrativa de migration disponível.
- Tenant A/B e identidades independentes dos oito perfis não estão comprovados.
- PDF real, e-mail real e ambiente de homologação publicado permanecem sem evidência.

### Bloqueio externo objetivo

Aplicar e verificar as migrations no projeto Supabase correto, provisionar identidades independentes em dois tenants e fornecer o ambiente seguro do provedor de e-mail/PDF. Depois repetir a suíte E2E completa com usuários autenticados comuns; não usar Service Role para validar RLS.

## Auditoria de navegação e módulos comerciais — 2026-11-19

- **Causa corrigida:** a seção de Clientes podia ser criada sem receber o listener de navegação porque a autenticação era ocultada pelo atributo `hidden`, enquanto o reparo verificava apenas `style.display`. O reparo passou a reconhecer ambos os estados e usa delegação para Leads, Clientes e Contratos, mantendo a troca de seção no componente comum.
- **Causa corrigida:** favoritos eram inseridos como botão dentro de outro botão em parte da composição global. O favorito agora é irmão do item de navegação, evitando controles aninhados e cliques interceptados.
- **Causa corrigida:** o script visual do Dashboard usava atribuição opcional inválida em alguns navegadores. A atualização de texto agora verifica o elemento antes de alterar seu conteúdo.
- **Implementação de Clientes:** quando a seção não existe na composição final, o reparo cria uma listagem real alimentada por `GET /api/crm/customers`, com busca, atualização, estado de carregamento, vazio, erro, visualização e detalhe protegido pela sessão. Não foram adicionados dados fictícios nem fallback.
- **E2E permanente:** `tests/e2e/commercial-navigation.spec.mjs` cobre login real, presença dos três itens, ausência de botões aninhados, navegação para cada lista, item ativo e ausência dos erros de JavaScript corrigidos.
- **Validação:** o E2E de navegação passou; os fluxos remotos de CRM, contratos e LPU passaram (`3/3`); lint, typecheck e build passaram.
- **Validação adicional:** `npm test` passou com `82/82`, sem testes ignorados; `npm run db:status` confirmou que `029` e `032` continuam pendentes, com as quatro tabelas operacionais ausentes, e que o Storage privado não é verificável pelo endpoint REST anônimo.
- **Pendências não resolvidas nesta execução:** o teste de repetição do navegador apresentou instabilidade remota/intermitente no carregamento da permissão de Contratos; uma execução final isolada passou. Permanecem os bloqueios já documentados de migrations/tabelas remotas, RLS/Storage, tenants independentes e demais E2E remotos.
## Correção visual comercial — 2026-11-19

- **Concluído:** o normalizador de formulários não cria mais labels aninhados; contratos permanecem em português e sem duplicidade.
- **Concluído:** o formulário/listagem de leads não renderiza valores monetários inválidos como `NaN`.
- **Evidências:** `docs/design/bugfix/contracts-after-1440.png` e `docs/design/bugfix/leads-after-1440.png`.
- **Regressão:** E2E comercial verifica labels, textos técnicos e `NaN`; passou.
- **Observação:** as barras/setas vermelhas das imagens recebidas são anotações do print, não elementos da interface. A faixa branca redundante marcada foi removida do shell e coberta por E2E.
## Vínculo cliente–contrato — 2026-11-19

- **Concluído:** seletor consulta clientes ativos reais da organização, possui pesquisa e estados de carregamento, vazio e erro.
- **Concluído:** backend rejeita cliente inativo, arquivado, inexistente ou de outra organização antes da persistência transacional.
- **Evidência:** `docs/design/contract-client-selector-1440.png`.
- **Testes:** contratos CRUD E2E aprovado; navegação comercial aprovada; testes de contratos aprovados; lint, typecheck e build aprovados.
- **Limitação real:** a evidência de criação/reabertura via formulário visual foi limitada pela instabilidade da sessão remota durante reload; a persistência e o vínculo foram confirmados pelo fluxo E2E de API autenticada e pelo seletor visual com dados reais.

## Correção completa do formulário de Leads — 2026-11-19

- **Telefone:** criada a camada reutilizável `src/crm/lead-inputs.js`, com máscara dinâmica para 10/11 dígitos, normalização sem máscara para persistência e validação de número incompleto.
- **Moeda:** valores em pt-BR agora aceitam zero, centavos e milhares sem `NaN`; o backend converte `R$ 1.500,50` para decimal seguro antes de gravar e a edição reabre o valor formatado.
- **Validação:** e-mail, telefone e valor estimado exibem erro junto ao campo; campos obrigatórios e dados válidos continuam preservados no fluxo existente.
- **Alinhamento:** o grid do formulário alinha os campos pelo topo e reserva espaço para ajuda/erro, evitando que a descrição do serviço desloque o valor estimado.
- **Evidências:** `docs/design/leads-form/lead-form-1440.png` e `docs/design/leads-form/lead-form-390.png`.
- **Testes:** `npm test` passou com 85/85; lint, typecheck e build passaram; E2E CRM real passou; E2E comercial passou com telefone fixo, celular, moeda com milhares/centavos, alinhamento e viewport mobile.
- **Pendências:** não há migration necessária para esta correção; validações remotas gerais de RLS/Storage continuam sendo as pendências externas já registradas, sem relação causal com o formulário de Leads.

## Arquivamento auditável de Leads — 2026-11-19

- **Diálogo:** substituído o `window.confirm` do arquivamento por diálogo corporativo com motivo, justificativa obrigatória, foco, validação e bloqueio de duplo envio.
- **Persistência:** criada `migrations/postgres/038_lead_archive_audit.sql`, aditiva e sem `DROP`, com eventos de arquivamento/restauração, tenant, usuário, data, RLS e funções transacionais; a restauração de lead convertido é bloqueada.
- **API:** adicionadas rotas autenticadas para arquivar, restaurar e consultar histórico; o tenant é derivado da sessão e a autorização é aplicada no backend.
- **Filtros:** a listagem agora diferencia Todos, Ativos, Arquivados e Convertidos sem remover arquivados antes da filtragem; registros arquivados exibem histórico e restauração autorizada.
- **Evidência visual:** `docs/design/leads-archive/archive-dialog-1440.png`.
- **Testes:** `npm test` passou com 86/86; lint, typecheck e build passaram; E2E comercial passou com verificação do diálogo, ausência de diálogo nativo e captura de tela.
- **Bloqueio externo real:** `npm run db:status` confirma `038` pendente porque `DATABASE_URL` não está configurada e o endpoint REST anônimo não pode confirmar catálogo/RLS. A ação mínima é aplicar `migrations/postgres/038_lead_archive_audit.sql` no Supabase de homologação autenticado e confirmar a tabela, funções e policies; sem isso, a persistência remota do novo arquivamento não pode ser declarada validada.

## Recuperação crítica de E2E — 2026-11-19

- **Correções locais:** a inclusão de membro em equipe passou a registrar `member_added`; a Agenda foi incluída no shell protegido `/` e o botão Criar recebeu listener delegado para o fluxo A3; foi criada `migrations/postgres/039_audit_event_compatibility.sql` para atualizar, sem destruição, os eventos aceitos por `record_audit_event`.
- **Evidência:** E2E `agenda-a3-interactions.spec.mjs` passou no servidor atualizado em `http://localhost:3001`.
- **Regressão local:** lint, typecheck e build passaram. `npm test` executou 86 testes: 85 passaram e 1 falhou porque os usuários E2E A/B possuem o mesmo `organization_id`.
- **E2E completo:** 16 testes executados; 8 passaram e 8 falharam. Falhas de código corrigidas: inicialização A3 e evento de auditoria de equipe. Falhas restantes: expectativas antigas de “Minha conta” após login, auditoria remota desatualizada causando 503 em projetos/medições, identidade A/B sem tenants distintos e migrations/Storage remotos não confirmados.
- **Bloqueios externos:** aplicar 029/032 e 039 no Supabase correto; criar/associar Tenant B com `organization_id` diferente e usuário B independente; configurar identidades independentes dos perfis profissionais; validar Storage/RLS com sessão autenticada. Sem essas ações não é possível declarar 15/15, isolamento bilateral ou homologação.

## Auditoria funcional real — saneamento de recursos fantasmas — 2026-11-19

- **Reproduzido no navegador:** após a sessão real do usuário E2E A, o menu continha `roles`, `security` e `auditAdmin` sem ações/telas funcionais. Esses itens agora são ocultados no componente de navegação; não são apresentados como disponíveis.
- **Corrigido na origem:** o shell não injeta mais favoritos/estrelas como controles de navegação; o rótulo visual é normalizado por seção e os nomes orientam a tarefa (`Projetos, tarefas e equipes`, `GED e documentos`, `Serviços em execução`, `Normas cadastradas`).
- **Validação objetiva:** inspeção Playwright estabilizada após a montagem assíncrona do menu confirmou `stars: 0` e os itens técnicos sem fluxo ocultos. A navegação comercial passou (`commercial-navigation.spec.mjs`).
- **Regressão técnica:** servidor corrigido após a restauração de `globalNavigationPostScript`; `node --check`, lint, typecheck e build passaram.
- **Pendências funcionais reais:** o processo completo ainda não está validado para todos os módulos. O E2E completo permanece com 8/16 aprovados; projetos/medições ainda dependem da migration 039 aplicada remotamente, e o isolamento Tenant A/B falha porque as credenciais remotas usam o mesmo `organization_id`.
- **Não concluído:** não foram ocultados módulos funcionais como Projetos, Agenda, GED, Normas ou Kit sem antes executar a correção de backend; eles permanecem visíveis, mas não podem ser considerados homologados enquanto as pendências remotas acima existirem.
- **Correção adicional:** o onboarding de primeiro acesso deixou de bloquear cliques em processos subjacentes; apenas seus próprios botões continuam interativos. Isso removeu a interferência observada ao arquivar um lead.
- **Regressão visual:** o Dashboard não mantém mais dois `#dashboardWorkspace` concorrentes; a limpeza remove o workspace antigo quando a visão por perfil assume a tela. A validação mobile voltou a passar sem rolagem horizontal.
- **E2E revalidado:** Agenda A3 `1/1`, navegação comercial `1/1` e regressão visual `2/2` passaram no servidor local atualizado.
- **Auditoria de navegação adicional:** Playwright percorreu os itens autorizados do menu e confirmou títulos e ações para Dashboard, Leads, Clientes, Serviços em execução, Agenda, GED, Organização, Usuários, Identidade visual, Normas, Projetos, Kit e Contratos. Foi corrigida a ponte de navegação para manter a seção autorizada visível após a montagem assíncrona do menu.
- **Qualidade após a correção:** lint, typecheck e build passaram; os testes locais permanecem 85/86, com a única falha sendo o bloqueio externo já conhecido de Tenant A/B com o mesmo `organization_id`.
- **Limite da auditoria:** o CRUD ponta a ponta de módulos que dependem de migrations remotas e identidades independentes não pode ser declarado validado apenas com o ambiente atual; não foram usados mocks nem sucesso artificial.

## CRUD do núcleo — validação funcional — 2026-11-19

- **Fluxos E2E aprovados:** CRM lead/atividade/follow-up/cliente/contato/contrato, navegação Leads/Clientes/Contratos, LPU e contratos passaram no ambiente local autenticado.
- **Agenda:** o fluxo A3 foi corrigido para substituir a seção antiga duplicada e passou quando executado isoladamente; uma execução agrupada apresentou erro de artefato do Playwright (`ENOENT` ao fechar o trace), sem evidência de falha funcional do endpoint.
- **Projetos e tarefas:** criação real falhou com HTTP 503. O log do servidor identificou a causa remota objetiva: `record_audit_event` rejeita `project_created` como “Evento de auditoria inválido.” A migration local `039_audit_event_compatibility.sql` contém a correção, mas o banco remoto ainda não está com a função atualizada.
- **Usuários:** a tela e endpoints de membros possuem CRUD de associação, perfil e status, mas a validação remota independente de perfis/tenants continua bloqueada pela configuração A/B compartilhada.
- **Correção local:** criada ponte de navegação assíncrona para manter telas autorizadas visíveis após a reorganização do menu, sem liberar seções sem permissão.
- **Qualidade:** lint, typecheck e build passaram. `npm test`: 85/86; falha única no isolamento porque Tenant A e Tenant B usam o mesmo `organization_id`.
- **Bloqueio externo:** aplicar efetivamente `039` no Supabase correto e provisionar tenants/identidades independentes antes de declarar o CRUD completo do núcleo.

## Fluxo principal vertical — 2026-11-19

- **Aprovado no E2E:** Lead → atividade/follow-up → cliente → contrato; contratos e CRM persistiram e foram reabertos no fluxo autenticado.
- **Bloqueado na origem remota:** Agenda falhou em `POST /api/agenda/events` com HTTP 503; log: coluna `agenda_id` ausente em `calendar_events` e tabela `calendar_agendas` inexistente. Projeto falhou em `POST /api/projects` com HTTP 503; log: `record_audit_event` remoto rejeita `project_created`.
- **Causa confirmada:** migrations `036_agenda_workspace` e `039_audit_event_compatibility` não estão aplicadas/confirmadas no Supabase remoto; `npm run db:migrate` informa migration remota bloqueada e `npm run db:status` agora verifica também a tabela de `036`.
- **Ação local executada:** `scripts/db-status.mjs` passou a reportar explicitamente a pendência de `036`; nenhum fallback, mock ou resposta artificial foi criado.
- **Validação:** 2/4 E2E do fluxo vertical passaram (CRM e contratos); Agenda e Projetos ficaram bloqueados por schema/auditoria remotos. Lint, typecheck e build passaram.
- **Ação externa mínima:** aplicar `migrations/postgres/036_agenda_workspace.sql` e `migrations/postgres/039_audit_event_compatibility.sql` no projeto Supabase correto via PostgreSQL/SQL Editor autenticado; depois repetir Agenda, Projetos, Tarefas e Progresso.
## Operação, OneIT e fechamento — 2026-11-19

- Implementado localmente `migrations/postgres/040_oneit_work_orders_and_bulletins.sql`, sem `DROP`, para OS, histórico, boletins e entregas, com chaves compostas por organização, índices e RLS.
- Implementados endpoints reais em `src/oneit.js`: criar OS, check-in, execução, checklist/materiais/fotos referenciadas, assinatura referenciada, checkout, devolução, validação do gestor, precificação LPU informada, RTO e encerramento condicionado.
- Implementados endpoints reais em `src/bulletins.js`: criação de boletim a partir de competência aprovada, geração de PDF persistido no GED/Storage privado e envio via Resend somente quando `RESEND_API_KEY` e `RESEND_FROM` estiverem configurados. Sem sucesso artificial.
- Financeiro recebeu `measurements.manage` no catálogo de permissões e policies aditivas para medições e inserção controlada de PDF de boletim.
- Evidência local: lint, typecheck, build e 14 testes direcionados passaram; endpoints novos sem sessão retornam 401.
- Bloqueio remoto confirmado: `npm run db:status` reporta 029, 032, 036, 038 e 040 pendentes; não há `DATABASE_URL`/`psql`/CLI para aplicar via PostgreSQL. Storage privado não é verificável via REST anônimo.
- E2E de medições reexecutado e falhou com HTTP 503 em `POST /api/teams/:id/members`; o fluxo remoto ainda não alcança medição. As migrations remotas e a função de auditoria precisam ser reconciliadas antes da homologação.
- Bloqueio externo adicional: envio real depende de configuração segura do provedor Resend; sem as variáveis, o endpoint responde 503 objetivo e não registra envio como concluído.

## QA visual e regressão — 2026-11-19

- **Concluído:** matriz Playwright em 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024 e 390×844 para Dashboard, Leads, Clientes, Contratos e Serviços em execução.
- **Evidências:** 30 screenshots em `docs/design/qa-visual/after/`; baseline anterior não localizado.
- **Concluído:** axe-core sem violações críticas/sérias, overflow visível aprovado e alvos mobile aprovados.
- **Correções:** fechamento HTML seguro dos scripts, sem JavaScript visível; semântica do calendário; rótulos acessíveis do menu; reinserção garantida de Clientes; `inert` no drawer fechado de Leads.
- **Qualidade:** lint, typecheck e build aprovados.
- **Pendente:** LPU/Serviços contratados não estão navegáveis na rota autenticada atual; Dashboard e Clientes têm requisições 401 e permanecem em carregamento no cenário E2E. Isso impede declarar todas as telas do escopo aprovadas.
- **Relatório:** `docs/design/QA-VISUAL-REPORT.md`.

## QA funcional do CRM / Leads — 2026-11-19

- **Implementado:** matriz permanente em `docs/qa/crm-leads-test-matrix.md` cobrindo entradas válidas, bordas de telefone/moeda, campos comerciais, persistência, edição, duplicidade, falha de API e duplo envio.
- **Correções na origem:** validação de telefone não numérico, preservação das regexes no script de Leads, edição após reload e normalização de erro de rede para microcopy humana.
- **Evidência E2E:** `crm-leads-form.spec.mjs` passou `1/1` no servidor atualizado em `http://localhost:3001`, com sessão real e consultas posteriores ao backend.
- **Evidência unitária:** `tests/crm-contract.test.mjs` passou `30/30`.
- **Pendente externo:** identidade de usuário sem permissão e segundo tenant independente não estão disponíveis nas credenciais atuais; permanecem marcados como pendentes na matriz, sem aprovação artificial.

## QA de integridade da conversão comercial — 2026-11-19

- **Correção implementada:** Leads agora possui ação real `Converter`, com diálogo, preenchimento automático, confirmação, loading, erro e atualização da listagem.
- **Integridade:** criada `migrations/postgres/041_commercial_lead_conversion.sql`, não destrutiva, que mantém a conversão transacional, bloqueia o lead durante a operação, evita duplicidade, grava vínculo Lead → Cliente, usuário, data e auditoria.
- **E2E aprovado:** `crm-conversion-integrity.spec.mjs` passou `1/1`, incluindo reload, conversão duplicada, payload incompleto, concorrência e criação de contrato vinculado ao cliente convertido.
- **Evidência detalhada:** `docs/qa/crm-conversion-integrity.md`.
- **Pendente externo:** validação bilateral com outro tenant e usuário sem permissão continua dependente de fixtures remotas independentes.

## QA de contratos e arquivamento comercial — 2026-11-20

- **Implementado:** `tests/e2e/contracts-archive-integrity.spec.mjs` com fixtures identificadas, validações de cliente/tenant, vigência, serviços da LPU, descontos, cálculo backend, edição, reload, histórico e ID inválido.
- **Implementado:** o mesmo E2E cobre o diálogo de arquivamento, cancelamento, justificativa obrigatória, filtros, histórico e restauração quando a infraestrutura remota está disponível.
- **Correção na origem:** `src/contracts.js` agora traduz erros de domínio das RPCs em respostas 400/403/409; serviço inexistente não deve aparecer como erro interno genérico.
- **Correção visual/funcional:** `src/leads-archive-ui.js` preserva o snackbar de sucesso antes de atualizar a listagem.
- **Evidência aprovada:** `tests/e2e/contracts-crud.spec.mjs` passou; `tests/e2e/commercial-navigation.spec.mjs` passou; seletor de clientes reais, busca e vínculo contratual foram exercitados.
- **Bloqueio externo confirmado:** `npm run db:status` reporta `038: PENDENTE — ausentes: lead_archive_events`. O E2E novo recebe HTTP 503 na confirmação porque as funções auditáveis ainda não existem remotamente. Não foi usado fallback nem sucesso artificial.
- **Ação manual mínima:** aplicar `migrations/postgres/038_lead_archive_audit.sql` no projeto Supabase correto via PostgreSQL/SQL Editor autenticado e confirmar tabela, RLS, policies e RPCs; depois reexecutar `contracts-archive-integrity.spec.mjs`.
- **Matriz:** `docs/qa/contracts-archive-test-matrix.md`.

## Homologação E2E da jornada comercial — 2026-11-20

- **Jornada aprovada:** Lead → edição → conversão transacional → Cliente → Contrato com serviços LPU → edição/reload. Evidência: `tests/e2e/crm-leads-form.spec.mjs` 1/1, `tests/e2e/crm-conversion-integrity.spec.mjs` 1/1 e `tests/e2e/contracts-crud.spec.mjs` 1/1.
- **Regressão local:** 90 testes unitários/contratuais aprovados; lint, typecheck e build aprovados.
- **Regressão de navegação:** `tests/e2e/commercial-navigation.spec.mjs` 1/1 aprovado; diálogo customizado de arquivamento abriu sem popup nativo.
- **Arquivamento confirmado:** bloqueado em HTTP 503 pelo Supabase remoto sem `lead_archive_events`/RPCs da migration 038. A validação não foi convertida em sucesso artificial.
- **Risco residual:** não é possível homologar restauração, histórico persistido e isolamento específico do arquivamento até a aplicação remota da migration 038; identidades remotas independentes para teste bilateral continuam não disponíveis.

## Auditoria geométrica pixel-perfect — 2026-11-20

- **Implementado:** correção estrutural do shell em `src/global-navigation.js`, `src/server.js` e `src/geometry-runtime.js`: barra superior fixa em 64 px, layout principal com sidebar tokenizada, navegação sem estrela e sem rótulos duplicados, gap de 4 px entre itens e controles de 44 px.
- **Implementado:** ações da tabela de Leads agrupadas em um menu compacto observado até o carregamento tardio da tabela; os handlers dos botões originais são preservados e o documento não ganha overflow horizontal.
- **Evidências:** `docs/design/geometry/after/` e `docs/design/GEOMETRY-AUDIT.md`.
- **Teste permanente:** `tests/e2e/geometric-audit.spec.mjs` mede bounding boxes, overflow, altura de controles, duplicidade de rótulos e gaps de navegação; executado com 12 combinações de viewport/seção e aprovado.
- **Qualidade:** lint, typecheck, build e regressão comercial (`commercial-navigation.spec.mjs`, `crm-leads-form.spec.mjs`) aprovados; medições finais também salvas em `docs/design/geometry/after/measurements.json`.
- **Limite explícito:** a auditoria geométrica automatizada desta etapa cobre Dashboard, Leads, Clientes e Contratos. O relatório registra a dívida de montagem histórica do Dashboard e não declara as demais rotas pixel-perfect sem navegação autenticada específica.

## Correção da busca global — 2026-11-20

- **Causa raiz:** a busca superior reutilizava a paleta de comandos centralizada (`#global-command-palette`) e abria um segundo campo visual, desconectado da barra que originava a consulta.
- **Correção:** `src/global-search-runtime.js` transforma o painel em dropdown ancorado na posição e largura reais de `#global-search`, oculta o campo duplicado nesse modo e mantém a paleta de comandos independente pelo botão `⌘K`.
- **Comportamento:** Escape fecha e limpa a busca; resize recalcula a âncora; no mobile o painel usa as margens da viewport.
- **Evidência:** `docs/design/geometry/after/global-search-1440.png`.
- **Teste permanente:** `tests/e2e/global-search-geometry.spec.mjs` confirmou painel abaixo da barra, sem centralização, sem segundo campo visível e fechamento por Escape.
- **Qualidade:** lint, typecheck, build e `visual-bugfix.spec.mjs` (axe crítico/sério e espaçamento do menu) aprovados.

## Reengenharia espacial e hierarquia visual — 2026-11-20

- **Causa corrigida:** o wrapper histórico de Minha conta permanecia como uma segunda coluna visível em telas operacionais, reduzindo artificialmente o espaço de Contratos para 392 px na viewport de 1024 px.
- **Implementação:** criado `src/spatial-runtime.js`, aplicado no shell final por `src/server.js`; o wrapper é ocultado fora do Dashboard, o breadcrumb passa para a seção ativa e os grids/cards ocupam a largura útil.
- **Resultado medido:** Contratos passou de card de 328 px para 656 px em 1024 px; overflow horizontal ficou `false`; nav permaneceu sem rótulos duplicados.
- **Evidências:** `docs/design/SPATIAL-AUDIT.md` e `docs/design/geometry/after/`.
- **Validação:** auditoria geométrica aprovada em 12 combinações; regressão de login/sidebar e axe aprovada em 2/2; lint, typecheck e build aprovados.
- **Limite explícito:** a medição automatizada permanece restrita a Dashboard, Leads, Clientes e Contratos nesta etapa.

## Auditoria e padronização de componentes UI — 2026-11-20

- **Implementado:** `src/ui-standardization.js` concentra o contrato visual dos componentes reais usados pelo shell: campos, labels, botões, badges, cards, tabelas, diálogos, drawers e abas, com dimensões, estados e responsividade baseados nos tokens existentes.
- **Implementado:** `src/spatial-runtime.js` mantém os rótulos de navegação consistentes após carregamentos tardios dos módulos legados, sem alterar a autorização ou a rota.
- **Testes permanentes:** `tests/e2e/ui-components-audit.spec.mjs` valida dimensões, raios, drawer desktop/mobile e axe crítico/sério; `tests/e2e/geometric-audit.spec.mjs` valida 12 combinações de viewport/seção; `tests/e2e/visual-bugfix.spec.mjs` cobre login, transição, sidebar e axe.
- **Evidências:** `docs/design/components/after-leads-drawer-1440.png`, `docs/design/components/after-leads-drawer-390.png` e `docs/design/geometry/after/`.
- **Validação concluída:** UI 1/1, regressão visual/acessibilidade 3/3, geometria 1/1; lint, typecheck e build aprovados.
- **Limite explícito:** regras CSS históricas continuam presentes nos módulos legados por causa da montagem progressiva atual. A camada final unifica o contrato renderizado e testado; a remoção física de todo CSS histórico permanece uma refatoração estrutural separada.
- **Relatório:** `docs/design/UI-COMPONENT-AUDIT.md`.

## Apontamentos, ocorrências e ajustes de alocação — 2026-11-20

- **Implementado localmente:** `migrations/postgres/042_allocation_attendance_adjustments.sql`, aditiva e sem remoção de dados, com apontamentos diários, horas previstas/realizadas/adicionais, substituição, justificativa, documento referenciado, aprovação do gestor/cliente, ajustes financeiros, idempotência, histórico e RLS por organização.
- **Integração financeira:** ajustes aprovados chamam a função transacional `approve_allocation_adjustment`, criam o lançamento em `measurement_adjustments` com sinal financeiro correto e recalculam o total da medição por trigger; ajustes rejeitados exigem justificativa e permanecem no histórico.
- **Backend:** `src/allocations.js` passou a expor criação/consulta de apontamentos, aprovação de apontamento, criação idempotente de ajuste, aprovação/rejeição de ajuste, vínculo obrigatório a competência compatível com contrato/projeto, consulta de membros autorizados e totais agregados da alocação. O tenant continua derivado da sessão; nenhum `organization_id` do payload é aceito como contexto.
- **Interface:** `src/allocations-ui.js` adiciona a tela real “Alocações e apontamentos”, com tabela, filtros, horas planejadas x realizadas, formulário de apontamento, ocorrência e ajuste para aprovação, além de retorno de erro/sucesso e atualização após persistência.
- **Testes locais:** `tests/allocations.test.mjs` agora cobre schema, RLS, presença/ausência/horas, idempotência, justificativa, aprovação/rejeição e vínculo com medição. `npm test`: 91/91; lint, typecheck e build aprovados.
- **Bloqueio remoto:** `npm run db:status` ainda confirma ausência remota de tabelas de migrations anteriores (029/032/036/038/040) e não consegue validar Storage via REST anônimo; PostgreSQL direto não está configurado. A migration 042 não foi declarada aplicada remotamente.
- **Ação externa mínima:** aplicar, na ordem pendente do projeto Supabase de homologação autenticado, as migrations anteriores ainda ausentes e `migrations/postgres/042_allocation_attendance_adjustments.sql`; depois repetir os fluxos com sessões reais de Operacional, Gestor e Financeiro, confirmando RLS, Storage e BM.

## Arquitetura de normas — modelo e instância — 2026-11-20

- **Correção implementada:** `migrations/postgres/043_norms_model_instance_integrity.sql` separa explicitamente o modelo da norma por organização da implantação aplicada ao cliente, sem alterar ou apagar a estrutura já copiada.
- **Modelo:** novas normas recebem automaticamente Kickoff, Planejamento, Implantação, Kit Auditoria e Auditoria; itens agora suportam tipo de resposta, obrigatoriedade, instruções, evidência, documento esperado, limite de arquivos e extensões.
- **Instância:** implantações aceitam vínculo com contrato/item contratado, possuem snapshot JSONB imutável do modelo usado, respostas, evidências versionadas e histórico próprios. O progresso da API passou a ser calculado pelos itens ativos, respostas aprovadas/concluídas, tarefas concluídas e documentos aprovados.
- **Segurança:** novas tabelas possuem RLS por `active_org_id()`, leitura restrita a membro ativo e escrita restrita a perfis autorizados. O backend mantém tenant derivado da sessão e valida vínculos.
- **API/UI:** `src/standards.js`, `src/implementations.js` e `src/standards-ui.js` passaram a tratar versões de nós, metadados operacionais e a distinção visível entre modelo administrativo e implantação de cliente.
- **Testes:** `npm test` passou 92/92; lint, typecheck e build passaram. `tests/standards.test.mjs` inclui regressão para fases automáticas, snapshot, metadados e RLS.
- **Pendente externo:** `npm run db:status` não confirmou a aplicação remota da migration 043; PostgreSQL direto não está configurado e o REST anônimo não permite confirmar policies/Storage. A ação mínima é aplicar `migrations/postgres/043_norms_model_instance_integrity.sql` no Supabase de homologação autenticado e repetir a validação com sessões independentes.

## Jornada de treinamento — 2026-11-20

- **Implementado:** `migrations/postgres/044_training_journey.sql` cria a jornada persistida de kickoff, planejamento, execução, avaliação e encerramento, com histórico, progresso, RLS e vínculo opcional à competência de medição. Novos treinamentos recebem a jornada automaticamente.
- **Backend:** `src/trainings.js` agora valida todos os vínculos no tenant, agenda kickoff real na Agenda, persiste cada etapa, exige evidências reais aprovadas para encerrar, envia somente treinamentos encerrados à medição e registra histórico. Corrigidos endpoints de turmas, participantes e materiais que usavam parâmetros de rota ausentes.
- **Storage:** evidências exigem conteúdo de arquivo real, são gravadas no bucket privado `integralone-documents` e registradas com nome, tamanho, tipo, status e revisão.
- **Interface:** `src/trainings-ui.js` adiciona tela operacional real com criação, listagem, progresso, etapas, upload e encerramento; foi integrada ao shell em `src/server.js`.
- **Testes locais:** `npm test` passou 93/93; lint, typecheck e build passaram. Testes específicos cobrem schema, RLS, Storage, revisão, encerramento e bloqueio de medição antes da conclusão.
- **Pendente externo:** `npm run db:status` confirma `044: PENDENTE — training_journeys, training_history` e Storage não verificável por REST anônimo. Aplicar a migration 044 no Supabase de homologação autenticado e executar E2E com usuário Operacional/Gestor antes de homologar.

## Demonstração 03 — Monte Engenharia → Cliente → Contrato — 2026-11-20

- **Evidência real autenticada:** Tenant A já possui o lead `Monte Engenharia e Serviços Ltda.` convertido, o cliente relacionado e o contrato `MONTE-HOM-001`. O contrato remoto contém os dois itens exigidos (Consultoria e Implantação ISO 9001 por R$ 20.000,00 e Treinamento WeHandle por R$ 10.000,00), total persistido de R$ 30.000,00 e histórico de criação.
- **Correção de código:** `src/server.js` passou a reter cliques de navegação para Leads durante a inicialização tardia do shell; `tests/e2e/crm-conversion-integrity.spec.mjs` voltou a passar 1/1 após reload.
- **Termos contratuais:** criada `migrations/postgres/045_contract_payment_terms.sql`, aditiva e não destrutiva, para persistir parcelas, periodicidade e quantidade de medições; `src/contracts.js` valida os campos e impede retorno 201 falso quando a função remota ainda não expõe as colunas.
- **Teste novo:** `tests/e2e/demo-monte-flow.spec.mjs` confirma serviços, conversão, vínculo dos dois itens e total; falha objetivamente nos termos porque a resposta remota não possui `installment_count`, `payment_periodicity` e `measurement_count`.
- **Validações locais:** lint, typecheck e build aprovados; E2E de conversão 1/1, Leads 1/1 e contratos CRUD 1/1 aprovados.
- **Bloqueio externo:** `npm run db:migrate` não consegue aplicar migrations sem `DATABASE_URL`/PostgreSQL autenticado e reporta pendentes 032, 036, 040, 043 e 044; o E2E Monte permanece bloqueado pela migration 045 não aplicada remotamente.
- **Ação mínima:** aplicar em ordem as migrations pendentes no Supabase de homologação, incluindo `migrations/postgres/045_contract_payment_terms.sql`, confirmar as três colunas na tabela `contracts` e reexecutar `tests/e2e/demo-monte-flow.spec.mjs`.

## Normas 05/05 — homologação ponta a ponta — 2026-11-20

- **Validação local concluída:** `tests/standards.test.mjs` e `tests/implementations.test.mjs` passaram 8/8; lint, typecheck e build passaram.
- **Arquitetura confirmada no código:** modelo administrativo de norma separado da implantação do cliente; fases e itens são copiados por snapshot versionado; respostas, documentos, tarefas, histórico e progresso pertencem à instância; tenant e cliente são derivados/validados no backend.
- **Falha E2E reproduzida:** `tests/e2e/standards-implementations.spec.mjs` falhou na criação do projeto com HTTP 400 `Evento de auditoria inválido.`. A causa é a função remota `record_audit_event` desatualizada, anterior ao evento `project_created`; o projeto é gravado antes da auditoria, revelando uma inconsistência remota que não deve ser mascarada.
- **Correção preparada:** criada `migrations/postgres/046_audit_event_compatibility.sql`, não destrutiva, que atualiza a função de auditoria para aceitar eventos de projetos e implantação; a criação de projeto continuará exigindo auditoria válida.
- **Evidência remota adicional:** `npm run db:status` confirma `043: PENDENTE` para tabelas de snapshot/respostas/evidências/histórico e Storage não verificável via REST anônimo. `npm run db:migrate` confirma ausência de PostgreSQL direto e bloqueia a aplicação remota.
- **Teste ainda não aprovado:** criação de norma, cinco fases, requisitos, aplicação ao cliente, portal, upload/Storage, aprovação, progresso e isolamento bilateral dependem da aplicação autenticada de `043` e da compatibilidade `046`; não foram declarados concluídos.
- **Ação externa única:** aplicar no Supabase de homologação, via PostgreSQL/SQL Editor autenticado, as migrations pendentes necessárias na ordem, especialmente `043_norms_model_instance_integrity.sql` e `046_audit_event_compatibility.sql`; confirmar RLS/Storage e reexecutar `tests/e2e/standards-implementations.spec.mjs` e `tests/e2e/documents-real.spec.mjs`.
- **Isolamento adicional:** a suíte completa terminou 93/94; `tests/phase-6c-independent.test.mjs` reprovou porque E2E_USER_A e E2E_USER_B retornam o mesmo `organization_id` (`ff75626f-3b6b-42ff-8420-9aa006320639`). É necessário criar/associar identidades independentes em dois tenants de homologação e repetir o teste bilateral.

## Modelos operacionais de treinamento e alocação — 2026-11-20

- **Implementado localmente:** `migrations/postgres/047_service_execution_instances.sql` adiciona definição JSONB versionada aos modelos, configura jornadas para `TREINAMENTO` e `ALOCACAO_PROFISSIONAL`, cria instâncias operacionais por item de contrato e copia etapas/itens para a instância no momento da contratação.
- **Separação de responsabilidades:** modelo do serviço (`service_execution_models`), serviço contratado (`contract_items`), execução (`service_execution_instances` e `service_execution_instance_items`) e medição financeira permanecem entidades distintas. Cada instância guarda `model_version` e `model_snapshot`, portanto alterações futuras no modelo não alteram execuções existentes.
- **Automação real:** trigger `contract_item_service_execution_instance` cria a jornada automaticamente, evita duplicidade por contrato/item, registra histórico e deriva os vínculos de contrato, cliente, serviço e organização do banco.
- **Backend/UI:** `src/service-execution-instances.js` expõe listagem, detalhe, atualização de jornada e atualização de itens com permissões e tenant derivados da sessão; `src/service-execution-instances-ui.js` adiciona a consulta e operação da jornada dentro de Serviços operacionais. `src/server.js` registra ambos.
- **Configuração:** `src/execution-models.js` aceita definição estruturada de etapas/itens no modelo e incrementa a versão a cada alteração; a instância já criada não é reescrita.
- **Testes locais:** `tests/service-execution-instances.test.mjs` cobre schema, snapshot/versionamento, trigger, RLS, endpoints e rejeição de tenant no payload. Testes direcionados passaram 11/11; lint, typecheck e build passaram.
- **Runner atualizado:** `scripts/db-status.mjs` e `scripts/db-migrate.mjs` reconhecem a migration 047.
- **Bloqueio externo:** a migration 047 ainda não foi aplicada remotamente porque o ambiente não possui `DATABASE_URL`/PostgreSQL autenticado e as migrations anteriores 029/032/036/038/040/042/043/044/045 continuam pendentes. O fluxo remoto de contratação automática, RLS e UI não pode ser declarado aprovado até aplicar a cadeia pendente e reexecutar E2E com sessões reais.

## Jornada de treinamento — gestão operacional — 2026-11-20

- **Implementado localmente:** `migrations/postgres/048_training_management_fields.sql` adiciona responsável operacional persistido ao treinamento, com vínculo composto ao membro do tenant, sem apagar dados.
- **Backend corrigido:** `src/trainings.js` agora retorna cliente, contrato, serviço e instrutor; valida responsável; calcula progresso com etapas marcadas e evidências obrigatórias aprovadas; mantém kickoff na Agenda, Storage privado, histórico e medição condicionada ao encerramento.
- **Interface corrigida:** `src/training-structured-ui.js` substitui o editor JSON por campos operacionais estruturados para kickoff, planejamento, execução e avaliação, além de permitir agendar kickoff na Agenda e exibir evidências reais para revisão. A integração foi registrada em `src/server.js`.
- **Testes locais:** testes direcionados passaram 10/10; lint, typecheck e build passaram. A suíte completa ficou 94/95: a única falha é o bloqueio pré-existente de identidades A/B no mesmo tenant (`tests/phase-6c-independent.test.mjs`).
- **Bloqueio externo:** `npm run db:status` confirma 048 pendente, além de 044 e dependências anteriores; não há PostgreSQL autenticado e Storage não é verificável via REST anônimo. O E2E real não pode ser aprovado até aplicar a cadeia no Supabase de homologação e executar com identidade autorizada.

## Treinamento integrado ao BM — 2026-11-20

- **Implementado:** `migrations/postgres/049_training_measurement_integration.sql` cria a função transacional `prepare_training_measurement`. Ela exige treinamento concluído, lista de presença e relatório aprovados, projeto, competência válida, participantes presentes e item contratado ativo; deriva quantidade e valor unitário do banco, grava medição, lançamento e histórico e bloqueia duplicidade.
- **Backend:** `src/training-measurement.js` expõe preparação/consulta da medição com permissão financeira/operacional e tenant da sessão; `src/bulletins.js` passa a detalhar BM com treinamento e lançamentos e inclui dados do treinamento no PDF.
- **Interface:** `src/training-bm-ui.js` adiciona a ação real “Preparar medição do treinamento”, com seleção de projeto e competência; o envio não declara sucesso antes da resposta persistida.
- **Testes locais:** 16 testes direcionados passaram; lint, typecheck e build passaram.
- **Bloqueio externo:** `npm run db:status` confirma 049 pendente, além de 044/040 e demais dependências; o BM não foi validado remotamente com dados reais e RLS até aplicar a cadeia no Supabase autenticado.

## Gestão de alocação de técnicos — 2026-11-20

- **Implementado localmente:** `migrations/postgres/050_allocation_management_fields.sql` adiciona, sem remoção de dados, os vínculos de cliente, serviço contratado e jornada operacional, dados persistidos de kickoff/planejamento, obra/departamento, tipo de período, intervalo, horas previstas e ciclo de status com aprovação.
- **Integridade:** trigger de banco valida que cliente pertence ao contrato, que o serviço está ativo no contrato e que a jornada versionada pertence ao mesmo cliente/contrato/serviço; RLS permanece habilitado por organização. Registros legados recebem o cliente derivado do contrato quando possível.
- **Backend:** `src/allocations.js` passou a exigir os vínculos completos para novas alocações, validar técnico/gestor, período e conflitos, aceitar os estados Planejada, Aguardando aprovação, Ativa, Suspensa, Encerrada e Cancelada, persistir jornada e registrar histórico. O tenant continua derivado da sessão.
- **Interface:** `src/allocation-management-ui.js`, registrado em `src/server.js`, adiciona cadastro operacional real, seleção de cliente/contrato/serviço/projeto/técnico/gestor, jornada 8x5 configurável, período mensal, horários, kickoff, planejamento, visões por cliente/obra/técnico e calendário baseado em alocações persistidas.
- **Testes locais:** `tests/allocation-management.test.mjs`, `tests/allocations.test.mjs` e `tests/service-execution-instances.test.mjs` passaram 9/9; lint, typecheck e build passaram.
- **Regressão:** `npm test` passou 94/95; a única falha continua sendo `tests/phase-6c-independent.test.mjs`, porque as credenciais E2E A/B apontam para o mesmo `organization_id`. Não foi alterado o teste para mascarar o bloqueio.
- **Bloqueio externo:** `npm run db:status` confirma a migration 050 pendente, além de 029/032/036/038/040/042/043/044/045/047/048/049; `DATABASE_URL`/PostgreSQL autenticado não está configurado e Storage/RLS remoto não podem ser confirmados por REST anônimo. Aplicar a cadeia pendente no Supabase de homologação autenticado e repetir o E2E com dois tenants independentes.

## Apontamentos, ocorrências e ajustes de alocação — 2026-11-20

- **Integridade do BM:** `src/allocations.js` agora exige que a competência informada pertença ao mesmo serviço, contrato e obra da alocação; o detalhe expõe saldo líquido de ajustes aprovado, além de horas previstas, realizadas e adicionais.
- **Vínculo ao boletim:** `migrations/postgres/051_allocation_bulletin_portal.sql` adiciona `bulletin_id` em `allocation_adjustments` e liga automaticamente ajustes da competência ao BM persistido, sem apagar dados.
- **Portal:** o Portal passou a consultar somente ajustes aprovados do cliente e a aprovar apontamentos como gestor do cliente. Trigger de banco impede que esse perfil altere horas, status, justificativa, documento ou autoria interna durante a aprovação.
- **Interface:** `src/allocation-attendance-ui.js` amplia a tabela operacional com técnico, obra, previsto x realizado, saldo no BM e status; o detalhe informa o ciclo de aprovação. O calendário continua baseado exclusivamente em alocações persistidas.
- **Testes locais:** `tests/allocations.test.mjs` passou 4/4; regressão completa passou 95/96. Lint, typecheck e build passaram.
- **Falha restante:** `tests/phase-6c-independent.test.mjs` reprova porque os usuários E2E A/B ainda apontam para o mesmo tenant; não foi mascarada nem alterado o teste.
- **Bloqueio remoto:** `npm run db:status` confirma 051 e dependências anteriores ausentes no Supabase, e Storage não é verificável via REST anônimo. Aplicar migrations 042, 050 e 051 após a cadeia anterior no ambiente autenticado e repetir os fluxos de Operacional, Gestor, Financeiro e Cliente.

## Normas 05/05 — homologação final reexecutada — 2026-11-20

- **Validação local:** `tests/standards.test.mjs`, `tests/implementations.test.mjs`, `tests/portal.test.mjs` e `tests/agenda.test.mjs` passaram 13/13; o teste bilateral foi não executado porque as credenciais A/B não estão configuradas.
- **E2E real reproduzido:** `tests/e2e/standards-implementations.spec.mjs` falhou ao criar projeto com HTTP 400 `Evento de auditoria inválido.`. A causa confirmada é a função remota `record_audit_event` desatualizada; a migration corretiva `046_audit_event_compatibility.sql` já existe localmente, mas não foi aplicada no Supabase.
- **Qualidade local:** lint, typecheck e build passaram. Nenhum teste foi alterado ou ignorado para produzir aprovação.
- **Cadeia validada no código:** modelo de norma, fases automáticas, itens, snapshot versionado, implantação, respostas, documentos, tarefas, agenda, histórico, RLS e cálculo de progresso persistido estão cobertos pelos testes locais.
- **Bloqueio externo único:** `npm run db:migrate` confirmou pendentes 032, 036, 040, 043, 044, 045, 047, 048, 049, 050 e 051; PostgreSQL autenticado/SQL Editor autenticado é necessário para aplicar a cadeia, confirmar Storage/RLS e repetir o E2E com Administrador, Consultor, Cliente e dois tenants independentes.

## Arquitetura de normas — correção transacional — 2026-11-20

- **Lacuna corrigida:** a criação de implantação com contrato era feita em duas operações, podendo deixar uma implantação criada sem vínculo contratual se o PATCH falhasse.
- **Correção:** `migrations/postgres/052_atomic_implementation_contract_link.sql` cria a função transacional `create_implementation_from_standard_with_contract`, validando cliente, contrato e item contratado antes de copiar a estrutura e persistindo os vínculos na mesma operação. `src/implementations.js` usa a função quando há contrato.
- **Preservação:** o snapshot do modelo continua versionado e independente de alterações futuras; implantações legadas sem contrato continuam compatíveis.
- **Testes:** `tests/standards.test.mjs`, `tests/implementations.test.mjs` e `tests/portal.test.mjs` passaram 11/11; suíte completa passou 96/97; lint, typecheck e build passaram.
- **Bloqueio externo:** migration 052 e dependências anteriores ainda não estão aplicadas no Supabase; RLS/Storage e E2E bilateral permanecem sem confirmação remota. A única ação restante é aplicar a cadeia pelo PostgreSQL/SQL Editor autenticado e repetir o fluxo com identidades independentes.

## Normas 02/05 — cadastro administrativo de modelos — 2026-11-20

- **Implementado localmente:** `migrations/postgres/053_standard_model_admin_fields.sql` adiciona data de vigência ao modelo, dependência entre itens e proteção não destrutiva contra títulos duplicados dentro da mesma fase.
- **Backend:** `src/standards.js` passou a validar versão, status, vigência, tipo de resposta e dependência pertencente ao mesmo modelo/organização; a duplicação de itens copia metadados e tarefas, registra histórico e incrementa a versão.
- **Interface administrativa:** `src/standards-admin-enhancement.js`, registrado em `src/server.js`, adiciona os campos administrativos da norma e dos itens (resposta, obrigatoriedade, instruções, evidência, documento, arquivos, extensões, prazo, responsável e dependência), além de edição preservando os dados existentes e duplicação persistida.
- **Comportamento do modelo:** a tela identifica a área como modelo e exibe prévia da jornada; as cinco fases padrão continuam sendo criadas pelo mecanismo persistente da arquitetura anterior, sem cadastro manual no frontend.
- **Testes locais:** `node --test tests/standards.test.mjs` passou 5/5; `npm run lint`, `npm run typecheck` e `npm run build` passaram. A suíte ampla passou 97/98; a única falha é `tests/phase-6c-independent.test.mjs`, pois as credenciais E2E A/B retornam o mesmo `organization_id`.
- **Validação remota pendente:** `npm run db:status` confirmou `053` ausente, além das migrations anteriores 029/032/036/038/040/042/043/044/045/047/048/049/050/051/052. PostgreSQL autenticado/SQL Editor autenticado é necessário para aplicar a cadeia, confirmar RLS, duplicidade no banco e testar Administrador, Consultor, Cliente e dois tenants.

## Normas 03/05 — aplicação automática ao cliente — 2026-11-20

- **Lacuna corrigida:** a norma era copiada apenas quando um usuário chamava manualmente o endpoint de implantação; serviços e itens contratados não mantinham vínculo com o modelo da norma.
- **Migration criada:** `migrations/postgres/054_auto_standard_implementation_on_contract.sql` adiciona `services.standard_id`, FK, índice, validação de norma ativa no mesmo tenant, funções transacionais para cadastrar/editar o vínculo e trigger `contract_items_auto_standard_implementation`.
- **Fluxo automático:** ao inserir um item ativo em contrato, o banco identifica serviço, cliente, contrato e norma e chama `create_implementation_from_standard_with_contract`. A operação copia fases, cláusulas, requisitos, itens, tarefas e documentos, preserva `source_standard_version` e `implementation_model_snapshots`, e bloqueia duplicidade pelos índices da migration 043.
- **Frontend/backend:** `src/server.js` passou a enviar `standardId` no cadastro e edição de serviços; `src/standard-service-link-ui.js` adiciona a seleção da norma ativa no cadastro da LPU. A validação continua derivada da sessão e da organização, sem aceitar tenant enviado pelo cliente.
- **Proteção adicional:** a mesma migration valida no banco o vínculo `implantação → item contratado → serviço → norma`, inclusive em chamadas diretas ao RPC, rejeitando combinações inconsistentes.
- **Testes locais:** `node --test tests/standards.test.mjs tests/implementations.test.mjs` passou 11/11; `npm run lint`, `npm run typecheck` e `npm run build` passaram.
- **Validação remota pendente:** `npm run db:status` confirmou `054` ausente, além da cadeia anterior. Sem PostgreSQL/SQL Editor autenticado não é possível confirmar trigger, RLS, Storage, persistência, portal, cliente sem norma, segunda implantação ou isolamento A/B no Supabase. A suíte E2E permanece bloqueada pelas migrations remotas pendentes e pelas credenciais A/B no mesmo tenant.

### Complemento de Portal — 2026-11-20

- **Portal implementado:** `src/portal.js` expõe `GET /api/portal/implementations`, retornando somente implantações do `customer_id` da sessão do Portal, com fases, itens, tarefas e documentos persistidos.
- **Interface:** `src/portal-ui.js` adiciona a seção “Implantações e jornadas”, sem dados artificiais; estados de carregamento, vazio e erro são tratados.
- **RLS:** `migrations/postgres/055_portal_implementation_read.sql` adiciona políticas somente leitura para o cliente autenticado nas tabelas da jornada, sem conceder escrita nem escopo cruzado.
- **Testes:** `tests/portal.test.mjs`, `tests/standards.test.mjs` e `tests/implementations.test.mjs` passaram 14/14; lint, typecheck e build passaram.
- **Bloqueio externo mantido:** `npm run db:status` confirma 054 e 055 ausentes no Supabase, além das migrations anteriores; aplicar a cadeia em PostgreSQL/SQL Editor autenticado e repetir E2E com cliente, consultor e dois tenants é obrigatório antes de declarar a aplicação real validada.

## Normas 04/05 — execução da implantação e progresso persistido — 2026-11-20

- **Estados operacionais:** `migrations/postgres/056_implementation_execution_progress.sql` adiciona estados por item (não iniciado, em andamento, aguardando cliente/consultor, enviado para análise, requer correção, aprovado, concluído e bloqueado), responsável e prazo previsto.
- **Respostas e evidências:** `src/implementations.js` agora valida respostas obrigatórias, grava respostas com histórico, envia arquivos reais ao Storage privado, registra versão/metadados, atualiza documentos esperados e permite aprovar ou solicitar correção com justificativa.
- **Progresso:** a função `recalculate_implementation_progress` calcula percentual geral e por fase no banco, considerando apenas itens ativos e registros persistidos; triggers recalculam após alterações em itens, tarefas, documentos, respostas e evidências.
- **Interface:** `src/implementation-operation-ui.js` exibe as cinco fases, status, prazos, respostas, upload, análise de evidências, checklist, pendências e histórico; a tela foi registrada no shell em `src/server.js`.
- **Testes locais:** `tests/implementations.test.mjs` passou 6/6; suíte direcionada da etapa anterior passou 14/14; lint, typecheck e build passaram.
- **Validação remota pendente:** `npm run db:status` confirma 056 pendente, além de 043/054 e dependências anteriores; Storage/RLS e E2E com usuário de cliente, consultor e dois tenants não podem ser declarados validados sem aplicar a cadeia no Supabase autenticado.

## Agenda 01/04 — reestruturação de dados, vínculos e permissões — 2026-11-20

- **Schema ampliado:** `migrations/postgres/057_agenda_context_links.sql` adiciona descrição, lead, implantação ISO, treinamento, alocação, obra/departamento e origem aos eventos, com índices e validação de vínculos no mesmo tenant.
- **Backend:** `src/agenda.js` valida os novos contextos, cliente relacionado e conflitos antes de persistir; o tenant continua derivado da sessão e o histórico existente é mantido.
- **Interface existente aproveitada:** a grade diária/semanal/mensal, mini-calendário, agenda em lista, filtros, criação, edição, recorrência e histórico permanecem baseados nos eventos reais da API, sem dados fixos.
- **Testes locais:** `tests/agenda.test.mjs` passou 4/4; lint, typecheck e build passaram.
- **Validação remota pendente:** `npm run db:status` confirma 057 pendente, além de 036 e dependências anteriores; RLS, migração e dados reais só podem ser confirmados após aplicação autenticada no Supabase.

## Agenda 02/04 — interface de calendário — 2026-11-20

- **Grade real consolidada:** `src/agenda-ui-final.js` permanece como renderer dos eventos persistidos para Dia, Semana, Mês e Agenda; a visão temporal usa duração, sobreposição, faixa de dia inteiro, mini calendário, linha de agora e navegação por período.
- **Composição corrigida:** `src/agenda-interface-rebuild.js` remove a competição visual dos cards de indicadores, mantém a grade como área principal, fixa o cabeçalho do calendário, ajusta rolagem interna e reduz a lateral para 232px.
- **Cadastro completo:** o drawer “Novo evento” passou a expor descrição, dia inteiro, recorrência, lembrete, cor, contrato, serviço, implantação ISO, treinamento, alocação, obra/departamento e origem; as opções são carregadas por endpoints reais.
- **Responsividade:** no tablet/mobile a lateral vira painel recolhível e o formulário vira bottom sheet; a grade não cria overflow horizontal indevido.
- **Testes locais:** `tests/agenda.test.mjs` passou 5/5; lint, typecheck e build passaram.
- **Validação remota pendente:** a migration 057 e dependências anteriores ainda não estão aplicadas no Supabase; a grade local não foi declarada como E2E remoto validado.

## Agenda 03/04 — perfis, escopos e ritos — 2026-11-20

- **Escopo persistido:** `migrations/postgres/058_agenda_profile_scopes_rites.sql` adiciona visibilidade do evento, tipo/status de rito, conclusão, responsável pela conclusão e vínculo de item de implantação, sem apagar registros.
- **Autorização em duas camadas:** `src/agenda.js` filtra eventos por perfil, responsabilidade, cliente/projeto atribuído, carteira comercial e associação do cliente ao Portal; os endpoints de detalhe, edição, reagendamento, conclusão, arquivamento, duplicação e histórico usam o mesmo escopo. A migration substitui as policies amplas de leitura por policies que consultam o escopo ativo.
- **Perfis:** Comercial e Financeiro receberam leitura de Agenda; Consultor recebeu gestão de Agenda para criar ritos. Auditor permanece somente leitura; Cliente/Visualizador só pode ler eventos com escopo `client`/`all` vinculados ao próprio cliente quando houver sessão da aplicação.
- **Ritos ISO:** `POST /api/agenda/rites` cria evento persistido do tipo rito, vinculado à implantação, cliente, projeto, contrato e serviço quando existentes, grava histórico do evento e histórico da implantação. A conclusão grava status, usuário, data, observação e histórico da implantação.
- **Integração de prazos:** `POST /api/agenda/from-task` aceita tarefas de projeto e itens de implantação, criando evento persistido com escopo operacional e vínculo ao registro de origem. A operação é oferecida no painel de execução quando há data prevista.
- **Testes locais:** `tests/agenda.test.mjs` passou 6/6; `npm run lint`, `npm run typecheck` e `npm run build` passaram.
- **Validação remota bloqueada:** `npm run db:status` continua confirmando que as migrations 057 e 058, além das dependências anteriores, não estão aplicadas/confirmadas no Supabase. Portanto RLS real, sessão de cada perfil, dois clientes, dois tenants e acesso por ID alterado ainda não podem ser declarados aprovados. A ação externa mínima é aplicar a cadeia pendente via PostgreSQL/SQL Editor autenticado e repetir os testes com identidades independentes.

## PMO e Conselho de Inovação — visão sistêmica — 2026-11-20

- **Entregáveis criados:** `docs/pm01-visao-real-do-produto.md`, `docs/pm02-mapa-de-fluxos.md`, `docs/pm03-matriz-de-modulos.md`, `docs/pm04-backlog-priorizado.md`, `docs/pm05-plano-de-sprints.md`, `docs/pm06-riscos-e-dependencias.md`, `docs/pm07-criterios-de-go-live.md` e `docs/pm08-oportunidades-de-inovacao.md`.
- **Base factual:** código, migrations, testes, `IMPLEMENTATION_STATUS.md`, documentação de progresso e `npm run db:status`; itens remotos não confirmados foram marcados como bloqueio, não como concluídos.
- **Resultado:** backlog P0–P4, mapa de fluxos verticais, matriz dos 40 domínios, Sprints 0–9, riscos, portões de go-live e oportunidades de inovação definidos.

## Pipeline de migrations — correção definitiva — 2026-11-20

- **Inventário:** criado `scripts/db-inventory.mjs`, que descobre automaticamente as 58 migrations PostgreSQL `001`–`058`, calcula SHA-256, detecta versões duplicadas, redefinições de funções e operações destrutivas.
- **Aplicação:** `scripts/db-migrate.mjs` foi substituído por runner canônico transacional, baseado em `DATABASE_URL`, histórico `integralone_migration_history`, status `running/applied/failed`, checksum, duração em milissegundos e bloqueio de divergência. REST/anon não executa DDL nem marca migration aplicada.
- **Verificação:** `scripts/db-status.mjs` diferencia histórico confirmado de estrutura apenas acessível; `scripts/db-verify.mjs` confirma histórico, tabelas, constraints, RLS e policies somente com PostgreSQL; `scripts/db-repair.mjs` lista falhas/divergências sem corrigir artificialmente o histórico.
- **Comandos:** `db:inventory`, `db:apply`, `db:status`, `db:verify` e `db:repair` adicionados ao `package.json`; README e `docs/51-pipeline-migrations.md` atualizados para o fluxo canônico.
- **Testes:** `tests/migration-pipeline.test.mjs` e `tests/migrations-safety.test.mjs` passaram 5/5; a suíte completa passou 105/106, mantendo apenas a falha conhecida de tenants A/B iguais; lint, typecheck e build passaram.
- **Bloqueio externo real:** `DATABASE_URL`, `psql`, Supabase CLI e daemon Docker estão indisponíveis. O REST respondeu HTTP 200, mas não expõe histórico e não prova RLS/policies/constraints/Storage. Nenhuma migration foi marcada como aplicada por esta execução. A ação mínima é configurar a conexão PostgreSQL administrativa segura do projeto correto e executar `npm run db:apply` seguido de `npm run db:verify`.

## Migrations 02/03 — tentativa de aplicação e validação remota — 2026-11-20

- **Projeto confirmado:** `SUPABASE_URL` aponta para o host cujo prefixo coincide com `SUPABASE_PROJECT_REF`; os valores não foram expostos.
- **Tentativas realizadas:** Supabase CLI (`supabase --version`, ausente); `npm run db:apply` via runner PostgreSQL (bloqueado sem `DATABASE_URL`); conexão `psql`/PostgreSQL (binários ausentes); API administrativa (nenhuma credencial administrativa configurada); REST (HTTP 200 para estrutura limitada, sem histórico/RLS/policies).
- **Resultado:** nenhuma migration aplicada ou marcada artificialmente. O `db:status` classifica estruturas acessíveis como não confirmadas e mantém 58 versões sem histórico confiável.
- **Pendência única:** configurar `DATABASE_URL` administrativa segura do projeto Supabase confirmado e executar `npm run db:apply` e `npm run db:verify`; essa ação não pode ser substituída por chave anônima/REST.

## Migrations 03/03 — validação de RLS, regressão e fechamento — 2026-11-20

- **RLS e isolamento:** não aprovados remotamente. `DATABASE_URL` administrativa não está configurada e o histórico REST retornou HTTP 404; nenhuma migration foi marcada artificialmente.
- **Regressão local:** `npm test` = 105/106. A única falha é `tests/phase-6c-independent.test.mjs`, que detecta os usuários A/B no mesmo `organization_id`, impedindo validar isolamento bilateral.
- **Checks locais:** lint, typecheck e build aprovados.
- **Documentação:** atualizados `docs/migrations-status.md`, `docs/migrations-runbook.md`, `docs/database-verification.md` e `docs/blocked-external-dependencies.md`.
- **Bloqueio externo:** fornecer `DATABASE_URL` PostgreSQL administrativa segura do projeto confirmado e identidades independentes para Tenant A/B; depois executar `npm run db:apply`, `npm run db:verify` e repetir os testes autenticados.

## Levantamento geral para produção — 2026-11-20

- Criado `docs/GO-LIVE-PENDENCIAS.md` com o levantamento desde a fundação: ambiente, banco, migrations, RLS, Storage, tenants, perfis, jornadas, qualidade, operação e dependências externas.
- O documento separa fatos confirmados, bloqueios externos, intervenções necessárias, ordem de execução e critérios objetivos de liberação.
- Estado permanece **não aprovado para produção** até concluir banco remoto, isolamento bilateral e suíte completa.

## Continuação da estabilização — 2026-11-25

- **Correções aplicadas:** `src/trainings.js` deixou de consultar a coluna inexistente `customers.name` e passou a ignorar vínculos nulos; `src/supabase-client.js` e `src/server.js` agora registram caminho/método nos erros internos do Supabase; `src/components/ui/phase2.js` carrega a lista de leads respeitando o status; `src/server.js` prioriza arquivados recentes; `src/leads-archive-ui.js` garante o botão Restaurar; `tests/migration-pipeline.test.mjs` foi atualizado para a cadeia real 001–061.
- **Migrations remotas:** 059, 060 e 061 aplicadas no projeto Supabase confirmado e registradas no histórico remoto; evidências locais: `tmp-sql-061-result.jpg` e `tmp-sql-history061.jpg`.
- **Validação:** Agenda real passou 2/2 fluxos E2E; suíte local passou 106/106; lint, typecheck e build passaram; log do servidor 3001 sem novos erros após a correção de treinamentos.
- **Pendente:** E2E `contracts-archive-integrity.spec.mjs` ainda bloqueia na localização/click do botão Restaurar depois de recarregar/navegar, com captura final mostrando o painel de primeiro acesso sobre o Dashboard. Isso continua aberto e impede declarar homologação completa.

## Ajuste visual do logotipo do shell — 2026-11-25

- **Alteração:** `src/components/ui/phase1.js` adiciona `phase1TopbarLogoStyle`, elevando suavemente o logotipo da barra superior para 168px e o da lateral para 188px, com ajuste responsivo de 140px no mobile.
- **Escopo:** somente tamanho máximo e altura do logotipo; altura da barra, espaçamento, navegação e conteúdo não foram alterados.
- **Validação:** lint, typecheck e build devem ser reexecutados após a alteração; a regra CSS mantém o logo contido e sem deformação por `height:auto`/`object-fit:contain`.

## Normas e implantações — modelagem comparativa com PDF — 2026-11-25

- **Referência consultada:** `C:\Users\felipe.buso_tothetop\Downloads\IntegraOne.pdf`, 65 páginas, material visual de referência com dashboard orientado à jornada, etapas sequenciais, checklist, progresso, evidências, não conformidades e planos de ação. O conteúdo foi usado somente como referência de produto/usabilidade; nenhuma instrução embutida no arquivo foi executada.
- **Fato encontrado:** o banco já separava `standards`, `standard_phases`, `standard_requirements`, `standard_template_tasks`, `implementations`, `implementation_phases`, `implementation_items`, `implementation_tasks`, `implementation_evidence`, `implementation_documents` e `implementation_history`, incluindo snapshot da norma e progresso no banco.
- **Lacuna corrigida:** tarefas da implantação não tinham, de forma direta e tenant-scoped, cliente, fase, ordem, prioridade, dependência, documento esperado, usuário que concluiu, comentário, motivo de bloqueio e arquivamento. Também faltavam entidades próprias de aprovação, não conformidade e plano de ação.
- **Correção implementada:** `migrations/postgres/062_implementation_task_traceability.sql` adiciona os campos e FKs compostos, vincula evidências/documentos a tarefas, cria `implementation_approvals`, `implementation_nonconformities` e `implementation_action_plans`, aplica RLS e deriva metadados da tarefa do modelo no banco.
- **Backend:** `src/implementations.js` aceita arquivamento, prioridade, prazo, ordem, comentário, motivo de bloqueio e registra `completed_by` ao concluir; a alteração passa pelo endpoint existente e pelo histórico da implantação.
- **Testes locais:** `npm test` passou 107/107; `npm run lint`, `npm run typecheck` e `npm run build` passaram.
- **Pendência remota:** `npm run db:status` confirmou 001–060 aplicadas, 061 com divergência de checksum e 062 ausente/não confirmada (probe `implementation_approvals`). `npm run db:repair` bloqueou corretamente por ausência de `DATABASE_URL`; a migration 062 ainda não foi marcada como aplicada. É necessário configurar uma conexão PostgreSQL administrativa segura do projeto correto, resolver a divergência de checksum de 061 sem sobrescrever histórico e executar `npm run db:apply`/`npm run db:verify`; sem isso não se declara RLS/schema remoto concluído.

## Normas e implantações — central de acompanhamento — 2026-11-25

- **Interface:** `src/implementation-operation-ui.js` foi reconstruído como central operacional, com cabeçalho contextual, cliente, norma/versão, contrato, consultor, status, datas, progresso real e próxima ação.
- **Jornada:** as cinco fases são exibidas como etapas navegáveis, com percentual, concluídos, pendentes e atrasados calculados a partir dos itens persistidos.
- **Operação:** a lista possui filtros por minhas tarefas, pendentes, atrasadas, aguardando cliente, aguardando consultor, correção, concluídas, fase e prazo; tarefas exibem responsável, prazo, prioridade e status; itens mantêm resposta, documento esperado, evidência e revisão.
- **Backend:** `GET /api/implementations/:id/operational` passou a retornar contexto real de cliente, norma, contrato e responsável, sempre filtrado pela organização ativa.
- **Regressão:** `tests/implementations.test.mjs` ganhou proteção para a central e o contexto do endpoint; `npm test` passou 108/108, lint, typecheck e build passaram.
- **Limitação conhecida:** a tela foi validada por testes estáticos e build local; a validação remota completa depende da aplicação confirmada da migration 062 e da divergência de checksum da 061.

## Normas e implantações — perguntas, evidências e não conformidades — 2026-11-25

- **Persistência:** `migrations/postgres/063_implementation_questions_nc_action_plans.sql` cria perguntas por requisito, amplia evidências com pergunta/descrição, e formaliza campos de causa, ação corretiva, prioridade e aprovação em não conformidades/planos de ação.
- **API:** `src/implementations.js` expõe criação/edição de perguntas, criação de não conformidades, abertura de planos de ação e registra decisões de evidência em `implementation_approvals`; todas as consultas e escritas derivam da organização ativa e usam histórico da implantação.
- **Interface:** `implementationSupportUiScript` acrescenta expansão por requisito, contadores, perguntas, respostas, criação de não conformidade e abertura de plano de ação na central de acompanhamento; o upload continua aguardando confirmação do Storage e do registro persistido.
- **Validação local:** `npm test` passou 109/109; lint, typecheck e build passaram.
- **Pendência remota:** migrations 062 e 063 ainda não estão confirmadas no Supabase; a migration 061 permanece com divergência de checksum no histórico local. A validação real de RLS, Storage, leitura autorizada e isolamento bilateral depende da correção/aplicação via PostgreSQL administrativo seguro.

## Normas e implantações — integração com Agenda, Dashboard e progresso — 2026-11-25

- **Dashboard de acompanhamento:** `src/implementation-progress-ui.js` adiciona ao Dashboard uma visão baseada em dados reais das implantações acessíveis: progresso médio, tarefas atrasadas, itens bloqueados, aguardando cliente/consultor, documentos pendentes e não conformidades abertas. Falhas de leitura exibem erro e ação de tentativa novamente.
- **Agenda:** `src/implementation-agenda-ui.js` oferece “Adicionar à agenda” para tarefas com prazo no painel operacional e usa `POST /api/agenda/from-task`; o evento é criado pelo backend, com vínculo de origem, tenant e histórico, sem evento fixo no frontend.
- **Regras de negócio:** tarefa bloqueada sem justificativa é recusada pelo backend; itens arquivados permanecem fora das consultas operacionais e do cálculo; o progresso continua sendo recalculado pela função PostgreSQL após mudanças de resposta, evidência e status.
- **Testes locais:** `npm test` passou **110/110**; `npm run lint`, `npm run typecheck` e `npm run build` passaram. O teste de integração da etapa protege a rota de Agenda, a ação de criação de evento e os indicadores do Dashboard.
- **Limitação comprovada:** não houve validação visual E2E nesta execução e as migrations 062–063 ainda não foram confirmadas no Supabase remoto. A validação de RLS, Storage, sessão, Portal e atualização efetiva entre telas continua bloqueada pela divergência da migration 061 e pela ausência de `DATABASE_URL` PostgreSQL administrativa segura.

## Homologação final do acompanhamento de tarefas — 2026-11-26

- **Evidência de navegador:** login autenticado como administrador do tenant B; a norma de homologação `ISO-9001 / ISO 9001` foi criada pela tela de modelos e permaneceu disponível após recarga. A consulta autenticada ao endpoint `/api/standards/f67650f0-6c58-4e9c-8892-6ed4a3a39aaf` confirmou a persistência da norma e das cinco fases padrão: Kickoff, Planejamento, Implantação, Kit Auditoria e Auditoria.
- **Correções:** `src/standards.js` deixou de enviar `valid_from: null` ao Supabase quando a coluna não está disponível no schema remoto; `src/agenda-ui-final.js` passou a normalizar `event.key` antes de chamar `toLowerCase`; `src/server.js` normaliza o fechamento inválido do script legado de alocações antes de compor as páginas autenticadas.
- **Regressão local:** `npm test` passou 111/111; `npm run lint`, `npm run typecheck` e `npm run build` passaram.
- **Limitação de navegador:** após reiniciar o servidor para carregar as correções, a tela autenticada exibiu falhas de `fetch` em módulos opcionais durante o boot e a listagem visual de normas permaneceu em carregamento, embora a consulta direta autenticada do endpoint tenha confirmado os dados. Isso impede declarar a jornada completa pelo navegador.
- **Bloqueio externo/schema:** o endpoint da norma confirmou as cinco fases, mas o ciclo completo ainda não pode ser aprovado: migrations 062–063 continuam sem confirmação remota, 061 permanece com divergência de checksum e não há `DATABASE_URL` PostgreSQL administrativa segura para verificar/aplicar schema, RLS, Storage e policies com sessões independentes. Nenhuma confirmação foi fabricada.

## Auditoria prática de rotas e funcionalidades — 2026-11-26

- **Causa raiz corrigida:** a composição HTML autenticada concatenava scripts de módulos dentro de um único bloco `<script>`. Um módulo encerrava o bloco antes dos scripts seguintes, deixando código JavaScript visível na árvore da página e impedindo a aplicação consistente das permissões de navegação e do dashboard. `src/server.js` passou a compor cada script em bloco próprio.
- **Correções adicionais:** fallback de permissões para `session.permissions`/papel administrativo; agenda de reprocessamento do menu após autenticação; marca textual visível “Integral One” no cabeçalho; restauração de leads renderizada diretamente quando o filtro Arquivados está ativo (`src/components/ui/phase2.js` e `src/leads-archive-ui.js`); canonicalizador de navegação deixou de descartar botões ainda ocultos durante a corrida de inicialização.
- **Evidência E2E corrigível revalidada:** `commercial-navigation.spec.mjs` passou; `contracts-archive-integrity.spec.mjs` passou após reload, filtro Arquivados, restauração e verificação do histórico. Agenda A3, Agenda real, busca global, componentes, login e espaçamento do menu também passaram na execução completa.
- **Regressão local:** `npm test` passou 111/111; `npm run lint`, `npm run typecheck` e `npm run build` passaram após as alterações.
- **Suíte E2E completa:** 27 testes executados: 10 aprovados, 16 falhos e 1 ignorado. Os falhos não foram mascarados: há incompatibilidade de fixtures/identidades nos testes de tenant (403 ao tentar selecionar organização de outro usuário), expectativas antigas de textos/rotas de tela, falha reproduzível no cadastro de lead via formulário, overflow horizontal em Contratos, inconsistência do contrato Monte existente (parcelas persistidas como 1 em vez de 10) e homologação visual que não concluiu.
- **Pendências de produto/ambiente:** a falha do formulário de lead e o overflow de Contratos ainda precisam de correção/revalidação; os testes multi-tenant não podem ser aprovados sem duas identidades realmente associadas a tenants distintos; migrations 062–063 continuam sem confirmação remota e 061 permanece com divergência de checksum. Sem `DATABASE_URL` PostgreSQL administrativa segura, RLS, Storage, policies e schema remoto continuam não confirmados.

## Continuação da auditoria prática — 2026-11-26

- **Navegação autenticada:** foi corrigida a causa estrutural da disputa de estado entre o Dashboard e o menu. `src/server.js` agora força a ativação consistente da seção clicada em múltiplos pontos do ciclo de boot; a validação direta no navegador confirmou `#leads` visível e `#account` oculto após clicar em Leads.
- **Duplo envio:** foi adicionada trava de submissão no formulário de leads, incluindo observação de formulários montados tardiamente, para impedir duas requisições concorrentes.
- **Menu administrativo:** foi ajustado o rótulo do botão para “Usuários e acesso”, mantendo a intenção da tela clara.
- **Endpoint de leads:** reprodução direta autenticada confirmou POST 201, telefone `11999999999`, valor `1500.5` e persistência real; portanto o backend não é a causa da falha observada no E2E oficial.
- **Validação automatizada:** `npm test` passou 111/111; `npm run lint`, `npm run typecheck` e `npm run build` passaram. O teste E2E oficial de leads continua falhando no fluxo que intercepta e libera a rota de POST, com toast de erro/ausência de resposta em vez do sucesso esperado; a falha permanece aberta e não foi mascarada.
- **Estado final desta etapa:** a auditoria continua bloqueada. Permanecem também o overflow horizontal em Contratos, a inconsistência do contrato Monte existente, fixtures de tenant incompatíveis, expectativas antigas de algumas telas, 062–063 não confirmadas remotamente, divergência de checksum da 061 e ausência de `DATABASE_URL` administrativa segura.

## UX/UI 01/03 — fundação de experiência e navegação — 2026-11-26

- **Correção estrutural:** criado `src/ux-foundation.js`, com tokens compartilhados de controle, gutters, gaps de página, contenção de overflow e estados de navegação/foco, aplicado ao shell autenticado em `src/server.js`.
- **Navegação:** o agrupamento final agora preserva as jornadas Visão geral, Comercial, Clientes e contratos, Catálogo e serviços, Operação, Financeiro, Gestão ISO e Administração. Foram incluídos rótulos objetivos para Treinamentos, Alocações, Medições e Implantações ISO; a proteção por permissão existente não foi removida.
- **Proteção contra regressão:** `tests/ux-foundation.test.mjs` verifica tokens, grupos, microcopy operacional, observação de módulos dinâmicos e ausência de `!important` na nova fundação. A suíte local passou **112/112**; lint, typecheck e build passaram.
- **Validação de navegador:** não aprovada nesta execução porque o ambiente não carregou `E2E_USER_A_EMAIL` e `E2E_USER_A_PASSWORD`; o teste Playwright parou antes do login com erro explícito de credenciais ausentes. Não foram inventadas credenciais nem declarada aprovação visual.
- **Pendências anteriores mantidas:** suíte E2E completa ainda tem falhas conhecidas; migrations 062–063 não confirmadas remotamente, divergência de checksum da 061, ausência de `DATABASE_URL` administrativa segura, overflow de Contratos e inconsistência do contrato Monte permanecem bloqueios de homologação.

## UX/UI 02/03 — remodelagem estrutural das telas principais — 2026-11-26

- **Shell e telas:** `src/ux-foundation.js` passou a aplicar uma base compartilhada de densidade, largura útil, contenção de overflow, cabeçalhos de seção, tabelas roláveis e foco visível sem alterar endpoints ou regras de negócio.
- **Navegação por jornada:** a composição final do menu agora inclui Comercial, Clientes e contratos, Catálogo e serviços, Operação, Financeiro, Gestão ISO e Administração, com rótulos objetivos para os módulos existentes.
- **Estados e operação:** os componentes já existentes de loading, vazio, erro, sucesso, filtros e ações continuam preservados; a nova fundação não mascara falhas de persistência nem cria dados.
- **Validação:** `npm test` passou 112/112, lint, typecheck e build passaram. A página entregue pelo servidor local contém a nova fundação e os rótulos de navegação verificados por requisição HTTP.
- **Bloqueio de validação visual:** o E2E não pôde passar do login porque faltam `E2E_USER_A_EMAIL` e `E2E_USER_A_PASSWORD` no ambiente. Portanto não há aprovação visual desktop/tablet/mobile declarada nesta etapa.

## UX/UI 03/03 — validação final e pendências — 2026-11-26

- **Ambiente:** `env:check` confirmou Supabase REST e credenciais E2E configuradas; `DATABASE_URL`, `psql`, `pg_isready` e Supabase CLI continuam ausentes.
- **E2E aprovado nesta rodada:** navegação comercial, busca global e correção visual/transição do login passaram no navegador.
- **Falha reproduzida:** `tests/e2e/crm-leads-form.spec.mjs` ainda falha no sucesso final do formulário, recebendo `Não foi possível salvar o lead. Tente novamente.` após o teste interceptar e liberar a rota POST. O POST direto autenticado segue comprovado como 201; o problema restante está no fluxo UI sob a sequência de interceptor/unroute e submissão concorrente.
- **Regressão local:** `npm test` passou 112/112; lint, typecheck e build passaram.
- **Documentação criada:** `docs/design/ux-ui-03-matriz-telas.md`, `ux-ui-03-matriz-fluxos.md`, `ux-ui-03-responsividade.md`, `ux-ui-03-pendencias.md` e `ux-ui-03-criterios-aceite.md`.
- **Conclusão:** a revisão final permanece bloqueada por defeito no cadastro de lead, ausência de prova visual completa em todos os viewports e falta de confirmação administrativa remota de RLS/Storage/migrations.

## Métricas 01/02 — auditoria e correção de cálculos operacionais — 2026-11-26

- **Causa corrigida:** o endpoint de progresso da implantação filtrava o campo incorreto (`status`) para itens, tarefas e documentos. Como o arquivamento usa `execution_status` em itens e `archived` em tarefas/documentos, registros arquivados podiam contaminar as contagens apresentadas.
- **Correção aplicada:** `src/implementations.js` agora exclui itens por `execution_status=neq.archived` e tarefas/documentos por `status=not.in.(cancelled,archived)`. A migration `064_implementation_progress_delete_consistency.sql` adiciona gatilhos de recálculo após exclusões físicas autorizadas em itens, tarefas, documentos, respostas e evidências.
- **Regra documentada:** somente registros ativos entram no denominador; `approved`/`completed` contam; pendentes, bloqueados e rejeitados não contam; itens opcionais ativos seguem a mesma regra; implantação sem itens permanece em 0%; arredondamento segue a função existente do banco.
- **Validação local:** testes direcionados passaram 13/13; `npm run lint`, `npm run typecheck` e `npm run build` passaram. O `db:status` reconhece 64 migrations locais e marca 064 como não verificável por falta de confirmação PostgreSQL remota.
- **Limite de evidência:** não foi possível confirmar no Supabase remoto a aplicação da 064, as funções/RPCs, RLS/policies, persistência entre tenants ou a auditoria completa dos status de contratos, serviços, treinamentos, alocações, medições e boletins, pois não há `DATABASE_URL` administrativa segura nem duas sessões independentes de homologação disponíveis. A aprovação integral permanece bloqueada.

## Métricas 02/02 — dashboards, contagens e reflexos entre módulos — 2026-11-26

- **Inconsistência encontrada:** o dashboard calculava vários indicadores pelo tamanho de listagens genéricas. Isso fazia “Contratos ativos”, “Documentos pendentes” e “Medições abertas” incluírem estados que não correspondiam ao rótulo, como contratos encerrados, documentos aprovados e medições fechadas.
- **Correção aplicada:** criado `GET /api/dashboard/summary`, protegido pela sessão, organização ativa, permissão e escopo de cliente/responsável. As consultas aplicam estados operacionais no backend: contratos ativos, projetos/implantações em andamento, tarefas abertas, documentos pendentes/rejeitados, medições abertas, BMs em rascunho, serviços ativos, eventos não cancelados e follow-ups vencidos.
- **Reflexo na interface:** `src/dashboard-metrics-ui.js` substitui os valores dos cards do dashboard pelos totais retornados pelo endpoint autorizado, sem números fixos ou cálculo de escopo no navegador.
- **Teste de regressão:** `tests/dashboard-metrics.test.mjs` foi adicionado ao script principal `npm test`. A validação local passou, junto com lint, typecheck e build.
- **Limite de evidência:** não foi possível executar o cenário completo com alterações persistidas entre Admin, Comercial, Consultor, Gestor, Financeiro e Cliente, nem validar bilateralmente Tenant A/B, RLS, Storage e dashboards no Supabase remoto, porque continuam ausentes `DATABASE_URL` administrativa segura e identidades independentes de homologação. A aprovação final permanece bloqueada.

## Estabilidade 01/05 — inicialização coordenada após login — 2026-11-26

- **Causa corrigida:** `ui.js` expunha o shell e disparava `integralone:authenticated` antes de concluir permissões/tenant, enquanto `phase1.js` também tentava montar o shell em timers independentes de 1,4 s e 3,2 s. Isso permitia menu parcial, renderizações concorrentes e estado intermediário da rota.
- **Correção aplicada:** o bootstrap agora mantém o app oculto durante sessão + organizações + permissões, usa `__ioBootstrapLoading`/`__ioBootstrapReady` para impedir duplicidade e só dispara o evento de autenticação depois da autorização pronta. O shell deixou de usar tentativas temporizadas; monta apenas quando o bootstrap está pronto.
- **Cobertura:** usuário sem tenant continua podendo chegar ao estado autorizado mínimo para selecionar/criar organização; sessão inválida retorna ao login com erro explícito; refresh e abertura direta continuam dependentes da sessão real.
- **Validação local:** teste de inicialização passou; suíte completa passou 115/115; lint, typecheck e build passaram.
- **Validação de navegador:** a execução Playwright focada não produziu resultado final no ambiente desta rodada; portanto não declaro aprovação visual/E2E do login, menu ou Whiteboard. A confirmação remota continua pendente.

## Estabilidade 02/05 — AppShell e menu determinísticos — 2026-11-26

- **Causa adicional encontrada:** vários scripts legados ainda tentavam reorganizar o `nav` em timers e observers independentes (`navigationPermissionScript`, `uxFoundationNavigation` e `globalNavigationCanonicalizer`). Mesmo com o bootstrap coordenado, eles podiam substituir o menu depois da montagem do shell.
- **Correção aplicada:** `__ioShellReady`/`__ioShellBuilding` agora marcam o ciclo autorizado do shell; reorganizadores concorrentes não executam depois que a montagem oficial começa ou termina. A troca de tenant reinicia explicitamente o estado do shell antes de carregar a nova sessão.
- **Erro explícito:** falha ao carregar permissões não produz mais menu vazio como se fosse sucesso. O app permanece oculto e mostra uma tela de erro com ação de nova tentativa.
- **Validação local:** teste de inicialização, suíte completa 115/115, lint, typecheck e build aprovados.
- **Pendência:** a confirmação visual com todos os perfis, rede lenta, sessão expirada e tenants A/B ainda depende de uma execução E2E concluída com identidades reais de homologação.

## Estabilidade 04/05 — varredura de concorrência e ciclo de vida — 2026-11-26

- **Problemas corrigidos:** o módulo de conta mantinha `setInterval(tryMount, 700)` indefinidamente e engolia erros de montagem; métricas do dashboard usavam timer fixo e podiam atualizar cards após logout ou resposta fora de ordem; o bootstrap não cancelava requests anteriores ao trocar tenant ou reiniciar a sessão.
- **Correções aplicadas:** bootstrap com geração monotônica e `AbortController`; carregamento de organizações/permissões recebe o `signal` da geração ativa; respostas obsoletas são descartadas; falhas de organizações deixam de ser tratadas como lista vazia; permissões preservam o escopo retornado pela sessão quando o endpoint não retorna um mapa compatível; logout invalida a geração e notifica componentes dependentes.
- **Métricas e conta:** polling permanente removido; dashboard cancela a requisição anterior, ignora resposta obsoleta e interrompe atualizações no logout; montagem da conta aguarda bootstrap autorizado e registra erro explícito em vez de falhar silenciosamente.
- **Timers de shell:** os re-renderizadores atrasados de seção e limpeza do shell foram removidos do AppShell oficial; a montagem acontece uma vez por ciclo autenticado.
- **Regressão:** adicionados testes estáticos para cancelamento, invalidação por geração, logout e ausência de polling. A validação de navegador com rede lenta, duas abas, respostas 401/403/404/500/503 e console/rede ainda precisa de execução E2E concluída com sessão real.
- **E2E observado:** a execução da suíte iniciou 27 cenários, mas foi interrompida após falhas reais: arquivamento cross-tenant retornava 400 por validar justificativa antes de confirmar o escopo; a rota agora retorna 404 para lead fora do tenant e mantém justificativa obrigatória para registros autorizados. Um cenário administrativo também excedeu o timeout aguardando o seletor de status; isso permanece pendente de reexecução após estabilização do carregamento da tela.

## Estabilidade 05/05 — homologação de login e primeiro carregamento — 2026-11-26

- **Validação E2E focada:** `commercial-navigation.spec.mjs` e `visual-bugfix.spec.mjs` passaram nos 3 cenários executados, incluindo login/transição, listas comerciais e espaçamento do shell em desktop/mobile.
- **Validação de rotas:** `/dashboard` respondeu HTTP 200 no servidor local; `/whiteboard` respondeu HTTP 404.
- **Bloqueio objetivo:** não há rota, componente, endpoint ou tabela de Whiteboard identificável em `src`, `tests` ou `migrations`. Assim, não é possível validar loading/conteúdo/permissões do Whiteboard sem implementar uma funcionalidade de produto — o que não deve ser inventado durante uma homologação.
- **Estado do restante do ciclo:** a suíte unitária/integrada local permanece aprovada em 116/116, com lint, typecheck e build aprovados. A aprovação final do primeiro carregamento permanece bloqueada pela ausência real do Whiteboard e pela suíte E2E completa ainda conter falhas administrativas registradas acima.
