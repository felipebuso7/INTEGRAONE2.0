# Auditoria visual e de UX — baseline

## Escopo e evidência

Auditoria feita sobre o código servido por src/ui.js, src/server.js, src/design-system.js e extensões de UI, com execução local em http://localhost:3000 e screenshots reais em [docs/design/before](./before/).

Viewports capturados: 1440×900, 1024×768 e 390×844. As screenshots usam a sessão E2E existente e não introduzem dados.

## Achados por tela

### Login — crítico

- Composição: no desktop há grande vazio no painel direito e o formulário fica sem título/descrição contextual; no mobile o painel institucional quebra palavras em uma coluna excessivamente estreita. Evidência: [login-1440](./before/login-1440.png), [login-390](./before/login-390.png).
- Hierarquia: logo, slogan e formulário não formam uma sequência de leitura; o CTA fica visualmente pequeno para a ação principal.
- Recuperação: o link aparece como botão azul pesado, competindo com “Entrar”; deve ser secundário e abrir estado separado.
- Estados: o loading e erro precisam reservar espaço estável e devolver foco à senha. Severidade: alta.

### Shell — crítico

- Header: exibe organization_admin e o nome/e-mail de teste; são dados técnicos para uma interface diária. Deve mostrar nome amigável e perfil traduzido.
- Navegação: “Menu” aparece como ação redundante no desktop; grupos e subitens misturam níveis de informação. Há navegação gerada por múltiplos scripts, risco de duplicidade e ordem instável.
- Largura: o shell deixa uma área vazia muito grande à direita em 1440px; conteúdo e navegação não usam um grid consistente.
- Breadcrumb: existe implementação, mas a composição não é claramente integrada ao PageHeader.
- Responsivo: a sidebar ocupa a coluna esquerda também em capturas mobile, enquanto o conteúdo fica deslocado. Severidade: crítico.

### Leads — crítico

- A captura mostra o formulário antes da listagem; o usuário não encontra sua carteira nem registros existentes. [leads-1440](./before/leads-1440.png).
- A tela não estabelece uma ação primária de listagem + criação. Ações de atualizar ficam isoladas abaixo do formulário.
- Campos estão em um card único, com densidade e agrupamento insuficientes; o fluxo de data entry não separa empresa, contato, funil e follow-up.
- Labels existem parcialmente, mas placeholders repetem o nome do campo e não substituem ajuda contextual.
- Não há evidência visual de busca, filtros, ordenação, paginação, estado vazio, erro contextual ou cancelamento no primeiro viewport.
- Telefone, moeda e data/hora exigem componentes consistentes; não devem depender do input nativo cru. Severidade: crítico.

### Minha conta / Dashboard — alto

- A rota ainda conserva cards de “Perfil” e “Alterar senha” abaixo do Dashboard, misturando visão geral e configuração pessoal. [account-1440](./before/account-1440.png).
- Há duplicidade de saudação/contexto e exposição de organization_admin; o perfil deve ser traduzido.
- A jornada ocupa espaço antes de resolver atenção principal; deve existir um próximo passo priorizado e estados de vazio explícitos.
- O Dashboard possui indicadores reais no estado autenticado, mas não há separação suficiente entre resumo, ação e configuração.

### Clientes, contratos e catálogo — alto

- As capturas de Clientes e LPU são estruturalmente equivalentes e não diferenciam claramente listagem, criação, detalhe e histórico. [customers-1440](./before/customers-1440.png), [lpu-1440](./before/lpu-1440.png).
- Contratos possuem formulário com fieldsets, porém a hierarquia de serviços, valores e vigência precisa ser orientada por etapas. [contracts-1440](./before/contracts-1440.png).
- Faltam padrões visuais consistentes para busca, filtros, ações por registro, confirmação de arquivamento e estado vazio.

## Sistema inteiro

- Tipografia: system-ui no shell base e regras adicionais sobrepostas; falta uma escala única com pesos e line-height definidos.
- Espaçamento: valores soltos em rem/px; não há contrato explícito de grid 4/8.
- Cor: azul primário forte e azul-petróleo coexistem sem papéis semânticos documentados.
- Estados: há classes de loading/empty/error, mas uso irregular e sem componente único.
- Componentes: extensões em string HTML/CSS no servidor geram duplicação e dificultam consistência.
- Acessibilidade: foco existe em parte do Design System, mas labels, aria, ordem de tabulação e alvos mobile precisam de validação por componente.

## Conselho de personas

### 1. Diretora de Produto SaaS B2B — alto

“A primeira leitura não explica o que devo fazer agora. O produto parece uma fundação técnica porque o shell e as telas administrativas aparecem juntos. Eu priorizaria um PageHeader consistente, um CTA único e separação estrita entre lista, detalhe e configuração.”

### 2. Pesquisador de UX — crítico

“A tela de Leads viola reconhecimento em vez de lembrança: mostra captura antes da carteira. A Lei de Hick é agravada por grupos e ações sem hierarquia. Coloque busca e filtros antes da tabela, e mova criação para drawer/página dedicada.”

### 3. Designer de UI — alto

“O grid não é perceptível: o hero e os cards não compartilham uma largura máxima estável. O painel esquerdo do login cria ritmo vertical exagerado. Precisamos de tokens, escala tipográfica e superfície com elevação controlada.”

### 4. Especialista em data entry — crítico

“O formulário de Lead é um formulário de banco de dados, não uma tarefa comercial. Campos devem ter label persistente, ajuda curta, ordem de preenchimento previsível, máscara e erro junto ao campo. Salvar e Cancelar precisam permanecer visíveis.”

### 5. Arquitetura de informação — crítico

“A sidebar mistura grupo, seção e item. Visão geral duplicada e Menu redundante aumentam a incerteza. Um único inventário de navegação deve produzir grupos, estado ativo e mobile drawer.”

### 6. WCAG 2.2 AA — alto

“Contraste e foco precisam ser medidos, não presumidos. O alvo de toque deve ter pelo menos 44×44px; o foco deve ser visível em links, selects, ícones e ações de tabela. O login mobile não pode criar overflow nem leitura fragmentada.”

### 7. Engenheiro de Design System — crítico

“A fonte de verdade está fragmentada entre ui.js, design-system.js e vários scripts injetados. Isso permite que uma correção visual não alcance a tela seguinte. Consolidaria tokens, Field, PageHeader, Table e Navigation antes de refazer módulos.”

### 8. Redatora UX — alto

“organization_admin, Fundação técnica e textos de ambiente são jargão. O produto deve dizer Administrador da organização, Ainda não há leads e qual ação pode ser tomada. Mensagens precisam explicar causa e próximo passo.”

### 9. Usuário final não técnico — crítico

“Eu não sei se estou vendo minha carteira ou criando um registro. Em Leads, não encontro clientes existentes. No Dashboard, vejo muitas caixas e não sei qual é a próxima tarefa. Eu esperaria uma lista e um botão Novo lead.”

## Severidades

- Crítico: login mobile, shell responsivo, navegação duplicada, Leads sem listagem, exposição de jargão no header.
- Alto: separação Dashboard/Minha conta, padrões de formulário/lista, tokens e estados, Clientes/Contratos/LPU.
- Médio: microcopy secundária, refinamento de ícones e elevação.
- Baixo: ajustes cosméticos após os fluxos principais.

