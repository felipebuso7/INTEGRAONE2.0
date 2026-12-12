# PMO 01 — Visão real do produto

**Data:** 2026-11-20  
**Fonte:** código em `src/`, migrations em `migrations/postgres/`, testes em `tests/`, `IMPLEMENTATION_STATUS.md`, `docs/design/PROGRESSO.md` e `npm run db:status`.  
**Status:** diagnóstico executável consolidado; homologação remota pendente.

## Resumo executivo

O Integral One é uma aplicação SaaS multi-organização, com backend em Node.js e integração por Supabase REST. O runtime não usa SQLite. O código contém CRM, clientes, contratos, catálogo/LPU, projetos, implantações ISO, Agenda, GED, Portal, treinamentos, alocações, medições, BM e autenticação por sessão.

O produto tem uma fundação vertical consistente no código e em testes locais, mas não está pronto para declarar go-live. A principal diferença entre “existe no código” e “é utilizável em produção” é a infraestrutura remota: o `db:status` atual não confirma a cadeia 029/032/036/038/040/042–054/056–058, Storage/RLS autenticados e identidades independentes por perfil/tenant.

## Fatos confirmados

- `npm test`: 105 aprovados, 1 reprovado em 106 testes; a falha é `tests/phase-6c-independent.test.mjs`, porque os usuários A/B retornam o mesmo `organization_id`. Os dois testes do pipeline de migrations agora fazem parte da suíte.
- `npm run lint`, `npm run typecheck` e `npm run build`: aprovados na última execução.
- `npm run db:status`: 022–025, 027–028, 033, 039 e 055 acessíveis; várias migrations posteriores ausentes ou não confirmadas; Storage não verificável via REST anônimo.
- A Agenda possui grade, views e endpoints no código, além de migrations 057/058 locais, mas o fluxo autenticado completo não foi aprovado remotamente.
- As migrations de normas separam modelo e instância, criam snapshot e calculam progresso persistido no código/migrations.
- O frontend e backend têm estados e validações em boa parte do CRM, contratos, implantação, treinamento e alocação; a prova remota ainda é a lacuna decisiva.

## Inferências de produto

1. O melhor eixo do MVP é a jornada comercial-operacional-financeira com ISO como diferencial, pois já há entidades e funções para ligar contrato, serviço, norma, implantação e medição.
2. A prioridade não é adicionar módulos: é aplicar a cadeia de banco, criar identidades independentes e fechar testes verticais com dados persistidos.
3. A Agenda e o Portal devem ser tratados como superfícies de autorização, não somente como UI; escopo por cliente/projeto precisa ser provado com acesso direto a endpoint e ID alterado.

## Estado por camada

| Camada | Estado real | Evidência | Decisão PMO |
|---|---|---|---|
| Interface | Parcialmente implementada e testada localmente | páginas/scripts em `src/`, testes e screenshots históricos | manter padrão; não abrir redesign amplo |
| Backend | Amplo, com rotas para os principais domínios | `src/server.js` e módulos de rotas | fechar autorização e transações |
| Banco | Esquema versionado localmente | 001–058 | aplicar e verificar cadeia remota |
| RLS/Storage | Declarados em migrations, não confirmados integralmente | migrations 022–058; `db:status` | bloqueio P0 de homologação |
| E2E multi-tenant | Não aprovado | falha 6C A/B no mesmo tenant | criar fixtures independentes |
| Produto | MVP vertical promissor, não homologado | testes locais e bloqueios documentados | executar Sprints 0–1 antes de novas features |

## Definição de produto utilizável

Uma capacidade só deve ser marcada como utilizável quando houver: tela funcional, endpoint real, persistência confirmada após reload, autorização no backend/RLS, estado de erro, teste automatizado e evidência de navegador. Abertura de rota, status HTTP 200 isolado ou presença de botão não são suficientes.

