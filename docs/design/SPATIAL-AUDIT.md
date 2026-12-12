# Reengenharia espacial — evidência de implementação

## Escopo

Auditoria executada no shell autenticado e nas telas Dashboard, Leads, Clientes e Contratos, em 1440×900, 1024×768 e 390×844. As dimensões foram lidas com `getBoundingClientRect()` durante o teste Playwright geométrico.

## Causa estrutural encontrada

Em telas diferentes de Dashboard, o `main` mantinha uma segunda coluna visível com o wrapper histórico de “Minha conta”. A seção ativa e esse wrapper dividiam a largura disponível. Em Contratos a 1024 px, a seção recebia 392 px e o card do formulário 328 px, embora houvesse 720 px úteis.

## Correção aplicada

`src/spatial-runtime.js` normaliza a composição compartilhada:

- oculta o wrapper legado quando outra seção está ativa;
- preserva esse wrapper apenas no Dashboard;
- move o breadcrumb para a seção ativa;
- faz a seção ativa ocupar toda a largura útil;
- mantém grids de formulário em duas colunas quando há espaço e uma coluna abaixo de 820 px;
- impede overflow horizontal no documento sem remover rolagem interna de tabelas;
- remove novamente nós de texto duplicados da navegação e mantém os rótulos canônicos.

## Medição antes/depois

| Tela / viewport | Antes | Depois |
|---|---:|---:|
| Contratos — seção, 1024 px | 392 px | 720 px |
| Contratos — card, 1024 px | 328 px | 656 px |
| Coluna reservada pelo wrapper legado | 328 px | 0 px |
| Overflow horizontal documentado pelo E2E | `true` | `false` |

## Evidências

- Screenshots finais: `docs/design/geometry/after/`.
- Medições finais: `docs/design/geometry/after/measurements.json`.
- Teste geométrico: `tests/e2e/geometric-audit.spec.mjs` — aprovado, 12 combinações.
- Regressão de login/sidebar e axe: `tests/e2e/visual-bugfix.spec.mjs` — 2/2 aprovados.

## Espaço intencional preservado

- respiro de 24–32 px entre shell, breadcrumb, título e conteúdo;
- padding interno dos cards para leitura e agrupamento semântico;
- rolagem horizontal interna de tabelas que excedem a largura mínima operacional;
- drawer ocupando a lateral inteira no mobile para preservar foco no formulário.

## Limitação

A auditoria automatizada cobre quatro telas representativas. Módulos condicionados por permissões ou migrations remotas ainda precisam de fixtures autenticadas específicas para serem medidos individualmente.

## Qualidade

- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
