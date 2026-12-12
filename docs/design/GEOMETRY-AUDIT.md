# Auditoria geométrica — 2026-11-20

## Escopo e método

Foi executado o teste Playwright `tests/e2e/geometric-audit.spec.mjs` com sessão autenticada real, em Dashboard, Leads, Clientes e Contratos, nos viewports 1440×900, 1024×768 e 390×844. As coordenadas foram obtidas com `getBoundingClientRect`; a tolerância usada para espaçamento entre itens foi de 2 px, com mínimo operacional de 4 px.

Evidências: `docs/design/geometry/after/` e `docs/design/geometry/after/measurements.json`.

## Defeitos corrigidos

| Defeito | Causa raiz | Correção | Evidência |
|---|---|---|---|
| Barra superior crescia para 116–138 px no mobile | regra responsiva aplicava `flex-wrap` e ferramenta de busca ocupava uma linha inteira | altura fixa de `var(--io-topbar-height)` e busca ocultada no mobile, mantendo controles no mesmo eixo | topbar medido em 64 px em 390, 1024 e 1440 |
| Sidebar mudava de referência e itens tinham rótulos duplicados | normalizadores concorrentes reescreviam os botões e adicionavam texto após o `span` | limpeza final do shell remove texto duplicado/estrela e preserva um único rótulo acessível; grid e alturas usam tokens | `duplicateNavLabels: []`; controles de 44 px; gaps de 4 px |
| Estrela sem função aparecia no menu | script global de favoritos inseria um botão de estrela dentro do item | elemento é removido no saneamento final e fica oculto também por CSS | screenshots after sem estrela |
| Ações da tabela de Leads encostavam/clipping | tabela auto-layout com largura intrínseca menor que o conjunto de ações | tabela usa largura mínima controlada e as ações são agrupadas em um menu compacto, preservando os handlers dos botões originais | screenshot `leads-1440.png`; `horizontalOverflow: false` |

## Medições finais

- Barra superior: 64 px em todos os viewports validados.
- Controles de formulário: 44 px nos campos principais; todos dentro da faixa 40–48 px testada.
- Navegação: gaps medidos de 4 px entre itens do mesmo grupo no shell estabilizado.
- Overflow horizontal do documento: `false` em 12 combinações de tela/seção.
- Rótulos de navegação divergentes do `aria-label`: nenhum (`duplicateNavLabels: []`).
- Ações dos Leads: um controle “Ações” por linha; os itens internos permanecem funcionais e não comprimem as colunas.

## Limitações constatadas

O shell ainda possui dois caminhos históricos de montagem: no primeiro paint do Dashboard há uma composição estrutural diferente da usada após a troca de seção, embora o teste estabilizado valide os valores finais e não haja sobreposição. Isso é uma dívida de arquitetura, não um bloqueio visual nos screenshots finais.

A auditoria desta etapa cobre quatro telas autenticadas representativas, não todas as rotas existentes. Não é correto declarar todas as telas pixel-perfect sem uma credencial/fixture que permita navegar por módulos condicionados por permissões e migrations remotas.

## Qualidade

- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- Playwright geométrico: 1 teste aprovado, 12 combinações viewport/seção capturadas.
- Playwright de regressão comercial: `commercial-navigation.spec.mjs` e `crm-leads-form.spec.mjs`, 2 testes aprovados.
