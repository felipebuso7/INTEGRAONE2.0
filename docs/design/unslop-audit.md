# Auditoria visual Unslop — Integral One

Data da auditoria: 2026-12-02  
Crédito: **unslop by @heydamir**, CC BY 4.0.

## Direção visual adotada

- **Produto:** IntegraOne coordena trabalho comercial, operacional e ISO desde o contrato até a medição mensal.
- **Personalidade:** preciso, calmo e discretamente humano.
- **Universo visual:** sala de controle de serviços, com neutros de tinta, superfícies claras e o verde/azul-petróleo da marca como acento funcional.
- **Momentos de destaque:** jornada do cliente, próxima ação, prazos, documentos e status de execução.
- **Assinatura:** um marcador curto de “próxima ação” que conecta cada tela ao passo operacional seguinte.

## Sinais encontrados (baseline)

Cada sinal abaixo corresponde a uma observação concreta da execução local e não a uma suposição sobre a regra de negócio.

- Alvos de ajuda e ações de tabela abaixo de 44 px em telas autenticadas, prejudicando toque e acessibilidade.
- Logotipo do cabeçalho sem `alt` em uma montagem de interface.
- Selects de filtro `#serviceOperationModel` e `#documentStatus` sem nome acessível.
- No celular, o menu lateral permanecia aberto após `Escape`, deixando o conteúdo atrás do painel e produzindo clipping aparente na tela de catálogo/LPU.
- O código contém várias camadas históricas de patches de navegação e UI (`*-fixed`, `*-final`, `*-sanitized`, scripts de geometria e normalização); isso aumenta o risco estrutural de disputa de estilos, embora não tenha sido removido nesta auditoria para preservar comportamento.
- Há scripts de observação e normalização executados em múltiplos momentos; eles exigem disciplina de manutenção para evitar deriva visual futura.

## Intervenções aplicadas

- Ajustados alvos `.io-help-button` e `.io-table-action` para dimensões mínimas de toque de 44 px.
- Corrigido `alt="Integral One"` no logotipo do AppShell.
- Adicionados rótulos acessíveis aos filtros de modelo de execução e status de documentos.
- Corrigido o fechamento do menu mobile por `Escape`, com sincronização de `aria-expanded` e estado do backdrop.
- Aplicadas regras responsivas para que o conteúdo do catálogo/LPU respeite a largura disponível em telas estreitas.
- Nenhum endpoint, migration, regra de negócio, RLS, Storage ou fluxo persistente foi alterado.

## Escopo visual exercitado

Login, Dashboard, Leads, Clientes, Contratos, Catálogo/LPU, Serviços contratados, Projetos, Agenda, Documentos/GED, Treinamentos, Alocações, Medições, Normas, Implantações e Administração foram percorridos pelo script de validação visual em 1440, 1024, 768 e 390 px.

## Evidências e testes

- O script `scripts/final-ui-validation.mjs` captura 80 screenshots por execução (login e módulos nos quatro tamanhos).
- A execução baseline encontrou 93 reprovações, principalmente alvos pequenos, rótulos acessíveis e clipping móvel.
- A execução final encontrou **0 reprovações** em 80 screenshots e quatro larguras, conforme `docs/design/final/validation.json`.
- Navegação por teclado: sem foco sem estilo e sem foco fora do viewport nas quatro larguras verificadas.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- Testes unitários: 131 aprovados, 0 falhas.

## UNSLOP 02/06 — tokens e espaçamento

- A escala compartilhada foi consolidada em múltiplos de 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48 e 64.
- A paleta canônica ficou baseada em neutros claros, azul-petróleo como acento e verde apenas para estados positivos; não foram criados gradientes, brilhos ou sombras coloridas.
- Foram uniformizados aliases de superfície, borda, texto, foco, raios, sombras, altura de controles e espaçamento de campos.
- Cabeçalhos de tabela perderam tracking artificial; grupos de navegação deixaram de depender de uppercase como recurso de hierarquia.
- O painel de login usa superfície sólida da marca; skeletons compartilhados não usam shimmer contínuo.
- A validação visual final novamente produziu 80 screenshots, com `failedChecks: 0` e foco por teclado aprovado nas quatro larguras.

Arquivos alterados nesta etapa: `src/ui-standardization.js` e este relatório. Nenhum dado, endpoint, migration, RLS ou regra de negócio foi alterado.

## Limites da evidência

Esta auditoria valida a interface local com Playwright e não prova homologação remota do Supabase, RLS, Storage ou persistência em produção. A indisponibilidade do navegador compartilhado foi contornada com execução local headless; por isso, a inspeção visual é evidência do build local, não de uma URL publicada.

## UNSLOP 03/06 — tipografia, ícones e microcopy

- A família Inter foi mantida como tipografia única: já era a escolha carregada pelo produto e oferece leitura consistente em português; não foi introduzida uma segunda família sem necessidade.
- A hierarquia compartilhada foi normalizada em pesos 400, 500 e 600, com line-height legível e sem uppercase decorativo ou tracking artificial em títulos, rótulos e cabeçalhos de tabela.
- Os números de indicadores e valores monetários usam numerais tabulares para facilitar comparação visual.
- O produto já possui um conjunto próprio de ícones SVG, por isso ele foi mantido como fonte única e recebeu normalização global de 18 px, espessura 1.8 e alinhamento; não foram introduzidos emojis nem uma biblioteca concorrente.
- Microcopy de ações críticas foi alinhada ao vocabulário operacional: “Criar lead”, “Cadastrar norma”, “Nova medição” e mensagens que orientam o próximo passo.
- A camada compartilhada `src/ui-standardization.js` aplica essas decisões também a conteúdo dinâmico, sem alterar endpoints, regras de negócio ou persistência.

Arquivos alterados nesta etapa: `src/ui-standardization.js` e este relatório.

## UNSLOP 04/06 — shell principal e hierarquia de navegação

- O shell final recebeu uma camada única de acabamento visual em `src/unslop-shell-patch.js`, aplicada depois das camadas históricas para evitar que o menu volte a uma aparência anterior.
- A navegação passou a usar grupos em frase normal, uma escala de espaçamento curta e consistente, item ativo com superfície discreta e ícones SVG alinhados em uma coluna.
- Foi adicionado um controle de recolhimento desktop com ícone, `title`, `aria-label` e estado `aria-expanded`; em telas pequenas o menu continua como drawer acessível, com o controle móvel usando ícone SVG em vez de caractere textual.
- O contexto da organização e do usuário permanece no cabeçalho existente; não foi criado um seletor fictício nem alterada a autorização.
- O Dashboard foi visualmente aliviado no shell: a faixa principal usa superfície sólida, os indicadores mantêm números reais e a chamada inicial deixa de ser uma saudação artificial.
- Foi removida da composição ativa a implementação histórica `dashboardProfileScriptStable`, que montava um segundo `#dashboardWorkspace` após o carregamento e causava a faixa duplicada “Integral One · Administrador / Olá…”. O `phase2AccountScript` permanece como único proprietário do Dashboard autenticado.
- Após a correção: `npm run lint`, `npm run typecheck`, `npm run build` e `npm test -- --runInBand` passaram (131 testes). As rotas protegidas principais responderam HTTP 200 e exibiram o login quando a sessão estava encerrada.
- A validação visual autenticada desta execução ficou pendente porque `E2E_USER_A_EMAIL` e `E2E_USER_A_PASSWORD` estão vazias no ambiente; a execução visual anterior registrada neste documento permanece válida para o build anterior, mas não é tratada como evidência da nova execução autenticada.
- Nenhum endpoint, migration, RLS, Storage, regra de negócio ou persistência foi alterado.

## UNSLOP 05/06 — acabamento, estados e motion

- A camada compartilhada `src/unslop-interactions-patch.js` consolidou raios de controles, foco visível, estados de loading, toasts, estados vazios e badges sem introduzir novos fluxos.
- Skeletons deixaram de usar shimmer contínuo; o rascunho da Agenda deixou de pulsar e permanece sinalizado por contorno estático.
- Foram removidos efeitos de escala em cartões do Dashboard e normalizadas transições para propriedades de cor, borda, sombra, opacidade e transform; `prefers-reduced-motion` reduz animações e transições.
- A proteção de duplo envio existente para Leads foi preservada; a nova camada oferece um contrato compartilhado (`data-prevent-double-submit` + `io:submit-finished`) para formulários que adotarem o padrão, sem interceptar formulários legados não marcados.
- Validação técnica desta etapa: lint aprovado em 72 arquivos, typecheck aprovado em 103 arquivos, build concluído e 131 testes aprovados. As rotas protegidas respondem com o shell de login quando a sessão está encerrada.

Crédito obrigatório: **unslop by @heydamir**, licença CC BY 4.0.

## UNSLOP 06/06 — validação final da remodelagem

Comparação dos artefatos `docs/design/before/account-1440.png` e `docs/design/final/account-1440.png`:

- Antes: login sobreposto ao shell, menu textual improvisado, espaçamento irregular e conteúdo legado misturado ao Dashboard.
- Depois: shell com logo, contexto do usuário, navegação agrupada, estado ativo, controle de recolhimento e Dashboard com hierarquia de trabalho.
- A composição atual foi inspecionada diretamente: `dashboardProfileIndicators` e o texto legado “Integral One ·” não são mais enviados ao navegador; o Dashboard moderno permanece no `phase2AccountScript`.
- Rotas protegidas principais respondem HTTP 200, exibem login sem sessão e não apresentam overflow horizontal no viewport móvel de 390 px.

Checklist técnico final: lint aprovado, typecheck aprovado, build concluído e 131 testes automatizados aprovados. A validação visual/E2E autenticada dos perfis, persistência, CRM, ISO e financeiro permanece pendente nesta execução porque não há `E2E_USER_A_EMAIL`/`E2E_USER_A_PASSWORD` configurados; os 401 observados em sessão encerrada são respostas esperadas de APIs protegidas, não sucesso simulado.

## Consolidação visual — pós UNSLOP 06/06

- Criada `src/unslop-consolidation.js` como última camada compartilhada de apresentação, alinhando cabeçalhos, grids, controles, superfícies, tabelas, estados vazios/erro/loading, ícones, foco e responsividade entre CRM, ISO, operação e financeiro.
- Nenhuma regra de negócio, endpoint, RLS, Storage ou dado foi alterado.
- Verificação local: 13 rotas principais protegidas responderam HTTP 200, exibiram a tela de login sem sessão e não apresentaram overflow horizontal em 390 px.
- Qualidade: lint aprovado em 73 arquivos, typecheck aprovado em 104 arquivos, build concluído e 131 testes automatizados aprovados.
- A validação autenticada por perfil e a confirmação visual completa permanecem condicionadas às credenciais E2E do ambiente.

