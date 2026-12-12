# Known Defects — Integral One 2.0

Data: 2026-11-28  
Classificação baseada em evidência local; itens remotos permanecem como bloqueios, não como defeitos confirmados.

| ID | Prioridade | Defeito/bloqueio | Como reproduzir | Causa provável | Impacto | Arquivos envolvidos | Correção necessária | Dependências |
|---|---|---|---|---|---|---|---|---|
| REC-001 | P0 | Schema remoto não verificável | Executar `npm run db:verify` | `DATABASE_URL` ausente e ferramentas PostgreSQL indisponíveis | Não permite aprovar migrations, RLS, policies, FKs ou Storage | `scripts/db-verify.mjs`, `scripts/db-status.mjs`, `.env.local` | Fornecer conexão segura do projeto correto e repetir inventário/aplicação/verificação | Acesso administrativo ao Supabase |
| REC-002 | P0 | Divergência de checksum da migration 061 | Executar `npm run db:status` | Arquivo local não coincide com histórico remoto disponível | Runner deve bloquear para evitar drift ou aplicação indevida | `migrations/postgres/061_reconcile_training_client_link.sql`, runner | Reconciliar com evidência do banco; não editar histórico às cegas | DBA/Supabase |
| REC-003 | P0 | Migrations 062–065 sem confirmação | Consultar `npm run db:status`/`db:verify` | Histórico/schema remoto incompleto | Campos de rastreabilidade, perguntas, planos e progresso podem faltar | migrations 062–065 | Aplicar/verificar em homologação; validar schema, RLS e regressão | `DATABASE_URL` |
| REC-004 | P1 | Isolamento bilateral não comprovado | Executar fluxos com Tenant A e B independentes | Não há evidência recente de duas sessões remotas válidas | Risco de acesso cruzado | migrations/RLS, módulos de domínio, testes E2E | Criar usuários/tenants e executar leitura, edição, arquivo e download cruzados | Supabase Auth/RLS |
| REC-005 | P1 | Storage privado não homologado | Upload/download com usuário de outro tenant | Catálogo e policies não confirmáveis por REST anônimo | Risco de exposição de documentos | `src/documents.js`, `src/portal.js`, migrations 023–026/034/055 | Confirmar bucket privado, policies, URL assinada e expiração | Acesso remoto autenticado |
| REC-006 | P1 | E2E completo não é evidência verde | Executar `npm run test:e2e` | Execução anterior apresentou falhas/instabilidade em admin, agenda, contratos e CRM | Fluxos reais ainda não aprovados | `tests/e2e/*`, `playwright.config.mjs` | Reexecutar com ambiente estável, corrigir causas e manter testes ativos | Usuários/tenant/DB de homologação |
| REC-007 | P1 | Composição de rotas por spreads pode ocultar duplicidades | Auditar chaves registradas em `src/server.js` | Vários objetos de rotas são combinados por ordem | Endpoint duplicado pode ser sobrescrito silenciosamente | `src/server.js`, módulos de rotas | Criar verificador de chaves duplicadas e contrato de rota | Decisão de refatoração |
| REC-008 | P2 | Variantes paralelas de UI | Comparar `*-ui`, `*-fixed`, `*-final`, `*-rebuild` | Correções incrementais foram empilhadas | Risco de regressões e comportamento divergente | `src/agenda*`, `src/portal*`, `src/implementations*`, `src/documents*`, `src/projects*` | Consolidar somente após estabilização do MVP; adicionar matriz de ownership | Não bloquear P0/P1 |
| REC-009 | P2 | Dashboard possui múltiplos scripts assíncronos | Abrir Dashboard em rede lenta e observar DOM/console | Scripts complementares montam/atualizam a mesma área | Flicker, duplicidade ou dados fora de ordem | `src/server.js`, `src/dashboard.js`, `src/dashboard-metrics-ui.js`, `src/global-navigation.js` | Consolidar ciclo de montagem e cancelamento; criar E2E de rede lenta | Ambiente navegador |
| REC-010 | P2 | Contrato de API diverge do padrão original | Comparar documentação e endpoints | Código usa `/api/...` e formatos por módulo, especificação prevê `/api/v1` | Integrações futuras mais difíceis | `src/server.js`, módulos de domínio, ESCOPO | Decidir compatibilidade/versionamento; não alterar durante recuperação sem necessidade | Decisão de produto |
| REC-011 | P2 | Domínios além do MVP estão parcialmente implementados | Comparar `ESCOPO` com migrations 019–065 e rotas especializadas | Escopo foi ampliado por solicitações posteriores | Superfície de teste e risco maior que o núcleo | treinamentos, alocações, medições, boletins, portal | Congelar; classificar como evolução até aceite formal | Decisão de escopo |
| REC-012 | P3 | Atualização de dev dependency disponível | Executar `npm outdated` | `@axe-core/playwright` 4.14.0 vs 4.14.1 | Baixo; não é falha de produção confirmada | `package.json`, `package-lock.json` | Atualizar após validar compatibilidade | Decisão de release |

## Itens não confirmados, não declarados como defeitos

- HTTP 401/403/404/500/503 em todas as rotas publicadas: não houve ambiente publicado nem varredura E2E completa aprovada nesta etapa.
- Erros de console/rede do navegador em produção: dependem de execução autenticada no ambiente correspondente.
- Perda de dados: não observada nesta inspeção; integridade remota continua sem prova administrativa.

## Regra de prioridade

Não iniciar redesign ou módulo novo enquanto REC-001 a REC-006 estiverem abertos. A primeira correção executável é infraestrutura de verificação remota; qualquer atalho por mock, REST anônimo como prova de RLS ou alteração manual de histórico é proibido.
