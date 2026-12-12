# Auditoria e padronização de componentes UI

Data da validação: 20/11/2026

## Resultado

Foi criada uma camada única de contrato visual para os componentes efetivamente usados pelo shell autenticado. A camada é aplicada no HTML final por `src/server.js` e usa exclusivamente os tokens já existentes (`--io-*` e `--md-*`). Ela corrige dimensões e estados sem alterar endpoints, permissões ou regras comerciais.

## Inventário validado

| Componente | Uso verificado | Padronização aplicada |
| --- | --- | --- |
| Input e busca | Leads, Contratos, shell e login | altura nominal de 44px, borda, raio, tipografia, placeholder e foco visível |
| Select | Leads e Contratos | mesma altura, borda, raio, foco e estado desabilitado dos inputs |
| Textarea | Leads e Contratos | altura mínima de 96px, padding e redimensionamento vertical controlado |
| Field/label/ajuda/erro | formulários comerciais | label acima, espaçamento por token e área reservada para ajuda/erro |
| Button | cabeçalhos, formulários e ações | altura, raio, foco, pressionado e desabilitado; ações compactas de tabela em 36px |
| Badge | status de Leads e tabelas | pílula, altura mínima, padding e tipografia consistentes |
| Card/workspace-card | listagens, formulários e shell | raio e elevação compartilhados |
| Table | Leads e demais listas comerciais | cabeçalho/célula com padding comum e moeda alinhada à direita |
| Drawer | criação de Lead | largura máxima de 560px, corpo rolável, cabeçalho e rodapé fixos padronizados |
| Dialog/actions | diálogos e confirmações existentes | raio M3, padding e grupo de ações consistente |
| Tabs | componentes de detalhe existentes | espaçamento e estado selecionado por token |
| Empty/loading/error | estados já existentes nas telas | preservados; não substituídos por sucesso artificial |

## Correções estruturais

- `src/ui-standardization.js` concentra o contrato dimensional e visual compartilhado. Não foram adicionados estilos locais a uma tela específica.
- `src/spatial-runtime.js` reconcilia rótulos da navegação quando módulos legados reescrevem o DOM depois do carregamento. Isso elimina a divergência entre texto visível e `aria-label` no estado final.
- A textarea não foi forçada à altura dos campos de uma linha: 44px é o padrão dos controles simples; 96px é o mínimo semântico para texto longo.
- O alinhamento de valores monetários foi mantido à direita na tabela de Leads para facilitar comparação vertical.
- O drawer mobile mantém o rodapé acessível e os controles com alvo mínimo de 40px; no desktop o limite é 560px para evitar formulário estreito ou modal pequeno.

## Duplicidades encontradas e tratamento

O projeto ainda contém módulos históricos (`phase1`, `phase2` e scripts de módulos antigos) com regras CSS próprias. A montagem atual é legada e esses arquivos não podem ser apagados sem risco de remover módulos ou handlers. Em vez de uma sobrescrita isolada por página, o shell final aplica o contrato compartilhado em `ui-standardization.js`, após a montagem dos módulos, e o teste E2E verifica o resultado renderizado.

Isso elimina a divergência visual observável nos componentes cobertos. A migração física de cada regra histórica para arquivos menores continua sendo uma atividade de refatoração, não foi declarada concluída nesta etapa.

## Evidências

- Vitrine real do drawer de Leads em [after-leads-drawer-1440.png](./components/after-leads-drawer-1440.png) e [after-leads-drawer-390.png](./components/after-leads-drawer-390.png).
- Capturas das telas comerciais em [docs/design/geometry/after](./geometry/after/).
- Teste de componentes: `tests/e2e/ui-components-audit.spec.mjs` — dimensões, raios, drawer, responsividade e violações axe críticas/sérias.
- Teste geométrico: `tests/e2e/geometric-audit.spec.mjs` — 12 combinações de viewport/seção, overflow, gaps, labels e controles.
- Teste de regressão visual/acessibilidade: `tests/e2e/visual-bugfix.spec.mjs` — login, transição, sidebar desktop/mobile e axe.

## Resultado dos checks

- `ui-components-audit.spec.mjs`: aprovado, 1/1.
- `visual-bugfix.spec.mjs`: aprovado, 2/2.
- `geometric-audit.spec.mjs`: aprovado, 1/1 com 12 medições internas.
- `npm run lint`: aprovado, 48 arquivos.
- `npm run typecheck`: aprovado, 76 arquivos.
- `npm run build`: aprovado.

## Limites conhecidos

Não há evidência nesta etapa de que todos os módulos históricos tenham sido convertidos fisicamente para os mesmos componentes React/JS; o sistema atual usa montagem progressiva de scripts. Por isso, a garantia entregue é do contrato visual renderizado e testado nas telas comerciais e no shell, enquanto a remoção completa dos estilos históricos exigiria uma migração estrutural separada.
