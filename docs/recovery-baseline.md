# Integral One — Recovery Baseline

**Data da inspeção:** 2026-11-26  
**Escopo:** inventário técnico sem redesign e sem alteração de regras de negócio.  
**Projeto:** `INTEGRAONE_V2`  
**Execução local:** `http://localhost:3000` — processo ouvindo na porta 3000.  

## Estado real

- A cópia local não possui metadados Git (`git status` retorna `not a git repository`); branch, histórico e diff não puderam ser confirmados.
- O backend está concentrado em `src/server.js`, com rotas e regras complementadas por módulos em `src/`.
- A interface é server-rendered e recebe scripts, estilos e patches por composição de HTML. Há componentes compartilhados em `src/components/ui/`, mas também há UI inline e strings extensas em `src/server.js`.
- A rota `/` responde HTTP 200 e renderiza o login sem sessão. A rota `/dashboard` também responde, mas a inicialização autenticada não foi homologada nesta etapa.
- O servidor local está operacional, porém a aplicação dispara várias chamadas protegidas antes de haver sessão.

## Verificações executadas

| Verificação | Resultado | Evidência |
|---|---|---|
| `npm run lint` | Aprovado | `lint passed (66 files)` |
| `npm run typecheck` | Aprovado | `syntax/typecheck passed (96 files)` |
| `npm run build` | Aprovado | `build completed` |
| `npm test` | Reprovado | 118 testes: 117 aprovados e 1 falho |
| Teste falho | Reprovado | `migration-pipeline.test.mjs`: esperava 64 migrations, encontrou 65 |
| `npm run db:status` | Atenção | 65 migrations locais; 061 divergente; 062–063 não confirmadas; 064–065 não verificáveis |
| `npm run db:verify` | Bloqueado | `DATABASE_URL` ausente |
| `npm run db:apply` | Bloqueado | não executa DDL sem `DATABASE_URL` |
| Supabase CLI | Parcial | `npx supabase` 3.4.0 disponível; link do projeto configurado falhou por privilégio insuficiente |
| Navegador sem sessão | Parcial | HTML 200; console com múltiplos 401 repetidos |
| E2E autenticado | Não executado nesta baseline | requer ambiente autenticado estável e banco remoto verificável |

## Migrations e banco

Inventário local confirmado: 65 migrations numeradas.

- `001`–`060`: registradas como confirmadas pelo mecanismo local de status.
- `061`: divergência de checksum.
- `062` e `063`: ausentes ou não confirmadas.
- `064`: não verificável.
- `065_reconcile_standard_model_admin_fields.sql`: presente localmente, ainda não verificável remotamente.
- A configuração `.env.local` possui URL, project ref e chave anon do Supabase, mas não possui `DATABASE_URL`.
- REST/anon não é evidência suficiente para confirmar DDL, histórico, constraints, índices, RLS ou policies.
- O `npm test` ainda possui expectativa rígida de 64 migrations, incompatível com o inventário atual de 65.

## Rotas e módulos encontrados

Rotas HTML observadas na composição do servidor:

- `/`
- `/dashboard`
- `/ajuda`
- `/portal`
- `/assets/brand/...`

Os endpoints são distribuídos entre `src/server.js` e módulos de domínio. Foram identificados domínios para autenticação, organizações, usuários, permissões, CRM/leads, clientes, catálogo/LPU, contratos, projetos/tarefas, agenda, normas, implantações ISO, GED, portal, treinamentos, alocações, OneIT, medições e boletins.

Risco: não há um catálogo único gerado de rotas e endpoints. A auditoria de cobertura depende de busca no código e testes específicos.

## Componentes, estilos e Design System

Fonte principal de tokens compartilhados: `src/components/ui/phase1.js`, com variáveis de cor, tipografia, espaçamento, raios, sombras, foco e dimensões de shell.

Componentes/estilos compartilhados encontrados:

- `src/components/ui/phase1.js`
- `src/components/ui/phase2.js`
- `src/ui.js`
- `src/ux-foundation.js`
- `src/global-navigation.js`
- `src/dashboard-metrics-ui.js`
- scripts de shell e domínio injetados por `src/server.js`

Duplicidades e sobreposições confirmadas no código:

- múltiplas camadas de estilo de login: `loginStyle`, `loginWireframeStyle`, estilos de fase 1 e patches adicionais;
- múltiplos construtores de navegação: `phase1ShellScript`, scripts de agrupamento, canonicalizadores, bridges e scripts de UX;
- estilos e comportamento aplicados por substituições sucessivas da página HTML;
- funcionalidades duplicadas entre componentes compartilhados, módulos de domínio e strings inline do servidor;
- código legado em `src/ui.js` coexistindo com a composição atual.

Essas duplicidades não foram alteradas nesta etapa.

## Console, rede e telas

### Confirmado no navegador sem sessão

Ao abrir `http://localhost:3000/`, a página responde 200 e exibe login, mas dispara chamadas protegidas sem autenticação, incluindo:

- `/api/auth/session`;
- `/api/standards?status=active`, repetida diversas vezes;
- `/api/contracts`;
- `/api/projects`;
- `/api/admin/members`;
- `/api/catalog/services?status=active`;
- `/api/crm/customers`;
- `/api/implementations`;
- `/api/trainings`;
- `/api/allocations`;
- `/api/service-executions`.

Essas chamadas retornam HTTP 401 e poluem o console. Não houve falha de transporte (`requestfailed`), mas existe carga desnecessária e risco de inicialização parcial/flicker.

### Não confirmado nesta baseline

- Jornada autenticada completa por perfil.
- Persistência real de cada CRUD no navegador.
- RLS bilateral entre tenants.
- Storage privado e downloads autorizados.
- Todos os botões e links clicáveis.
- Ausência de 404/403/500/503 em todos os módulos.
- Responsividade completa em todos os módulos.

## Menus e botões

O código possui agrupamento por domínios e ações de CRUD, e os testes estruturais verificam a existência de várias ações. Porém, a inspeção realizada nesta etapa não comprova que cada ação conclui o processo no navegador.

Riscos encontrados:

- menu pode ser reconstruído por mais de um script;
- permissões e menu dependem de chamadas assíncronas distintas;
- há páginas e módulos cuja funcionalidade real ainda depende de validação E2E autenticada;
- a presença de um botão nos testes não comprova endpoint, persistência ou atualização da tela.

## Problemas prioritários

| Prioridade | Problema | Impacto |
|---|---|---|
| P0 | Banco remoto não verificável/aplicável sem `DATABASE_URL` | migrations, RLS e schema podem divergir do código |
| P0 | Migration 061 com checksum divergente | código e banco podem representar versões diferentes |
| P0 | Migrations 062–065 sem confirmação remota | funcionalidades dependentes podem falhar no Supabase |
| P1 | 117/118 testes passam; 1 falha por contagem de migrations | suíte não está verde |
| P1 | Chamadas protegidas repetidas antes do login | console poluído, carga excessiva e risco de race condition |
| P1 | Scripts de navegação/login duplicados | flicker, ordem de execução imprevisível e regressões |
| P1 | Ausência de Git nesta cópia | sem rastreabilidade segura das mudanças |
| P2 | Rotas não catalogadas centralmente | auditoria de cobertura incompleta |
| P2 | Botões e fluxos não validados ponta a ponta | risco de recursos fantasmas |

## Dependências externas

- `DATABASE_URL` PostgreSQL administrativa do projeto correto, com privilégio para aplicar DDL.
- Confirmação de que o project ref configurado é o ambiente alvo.
- Permissão Supabase suficiente para consultar status/link e aplicar migrations.
- Usuários independentes para os perfis e tenants de homologação.
- Ambiente E2E autenticado reproduzível.
- Repositório Git correto ou confirmação formal da origem desta cópia.

## Riscos

- Deploy pode levar código para um schema remoto diferente do esperado.
- Migrations podem ser consideradas aplicadas sem validação estrutural real.
- Mudanças em scripts compartilhados podem corrigir uma tela e quebrar outra.
- Chamadas de boot antes da sessão podem produzir estados parciais.
- Ausência de rastreabilidade Git dificulta rollback e auditoria.

## Ordem recomendada de correção

1. Recuperar o repositório Git correto e congelar a origem da release.
2. Configurar `DATABASE_URL` segura e acesso administrativo ao projeto Supabase correto.
3. Reconciliar a expectativa da suíte com o inventário real de migrations, sem mascarar divergências.
4. Resolver checksum 061 e confirmar/aplicar 062–065 com histórico e validação pós-migration.
5. Validar tabelas, colunas, FKs, índices, RLS e policies remotamente.
6. Impedir qualquer chamada protegida antes de sessão, tenant e permissões estarem prontos.
7. Consolidar os scripts duplicados de login, shell, navegação e estilos.
8. Executar E2E autenticado por perfil, tenant e escopo.
9. Auditar botões, endpoints, persistência, Storage e responsividade.
10. Só então iniciar homologação formal e preparar produção.

## Critério para sair da baseline

Esta recuperação só deve ser considerada encerrada quando: o banco remoto estiver verificável por conexão autenticada; migrations e checksum estiverem reconciliados; a suíte estiver verde; o boot não gerar 401 repetidos nem renderização parcial; e os principais fluxos tiverem evidência E2E autenticada.
