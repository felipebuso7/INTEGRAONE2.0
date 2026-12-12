# MVP consolidado — estado canônico

Data: 2026-11-18. Escopo congelado: Integral One V2 existente; não iniciar novos módulos.

> **HISTÓRICO:** o rebaseline oficial atual está em `docs/00-visao-consolidada.md` até `docs/07-riscos-e-bloqueios.md`.

Este é o documento canônico de estado. Os relatórios anteriores permanecem como histórico e não são prova isolada do estado atual.

## Evidência desta consolidação

| Verificação | Resultado | Evidência |
|---|---|---|
| lint | CONCLUÍDO | `npm run lint` — 28 arquivos |
| typecheck | CONCLUÍDO | `npm run typecheck` — 42 arquivos |
| build | CONCLUÍDO | `npm run build` |
| testes automatizados | PARCIAL | 79 testes: 78 pass, 1 skip por credenciais reais ausentes |
| E2E | CONCLUÍDO localmente | 11/11 passaram com as identidades disponíveis |
| SQLite no runtime | CONCLUÍDO | teste de ausência de adaptador SQLite aprovado |
| Supabase REST | CONCLUÍDO | health/status respondeu; não substitui catálogo PostgreSQL autenticado |
| RLS remoto completo | PENDENTE | REST não confirma todas as policies nem `relrowsecurity` |

## Matriz única do MVP

| Área | Código/telas | Migration local | Estado | Evidência ou bloqueio |
|---|---|---|---|---|
| Autenticação e sessão | `src/server.js`, `src/supabase-client.js`, login/logout | 001, 002 | PARCIAL | E2E administrativo passou; login real dedicado permanece skip |
| Organizações e tenant | `src/server.js`, `src/security.js` | 001, 008–012 | PARCIAL | contexto derivado da sessão; catálogo/policies remotos completos pendentes |
| Papéis legados | admin, manager, commercial, operational, viewer | 005, 006 | CONCLUÍDO localmente | backend, navegação e E2E administrativo cobrem papéis existentes |
| Perfis obrigatórios novos | `PROFILE_MATRIX` | ausente | P1 PENDENTE DE MIGRATION | constraint atual só aceita papéis legados; faltam identidades persistidas |
| CRM | `src/crm/*` | 002–004, 015 | CONCLUÍDO localmente / remoto não reconfirmado | testes e E2E cobrem fluxo; RLS remoto integral pendente |
| LPU e serviços | `src/contracts*.js` | 007 | CONCLUÍDO localmente / remoto não reconfirmado | CRUD, preço, duplicidade e isolamento cobertos |
| Contratos | `src/contracts*.js` | 017 | CONCLUÍDO localmente / remoto não reconfirmado | cálculo, itens, reload e isolamento cobertos |
| Projetos e tarefas | `src/projects*.js` | 014 | CONCLUÍDO localmente / remoto não reconfirmado | vínculo, progresso, CRUD e isolamento cobertos |
| Normas e implantação | `src/standards*.js`, `src/implementations*.js` | 013, 016, 018 | CONCLUÍDO localmente / remoto não reconfirmado | hierarquia, cópia versionada e progresso cobertos |
| Agenda | `src/agenda*.js` | 022 | CONCLUÍDO localmente / remoto acessível via REST | CRUD, recorrência, vínculos e isolamento cobertos |
| GED e Storage | `src/documents*.js` | 023, 026 | PARCIAL | E2E local passou; 026/policies Storage não verificáveis via REST anônimo |
| Portal | `src/portal*.js` | 024 | PARCIAL | E2E passou com identidades disponíveis; visualizador externo independente não confirmado |
| Medições | `src/measurements*.js` | 025 | CONCLUÍDO localmente / remoto acessível via REST | fluxo e isolamento cobertos; catálogo SQL remoto pendente |
| Branding por tenant | `src/branding*.js` | 027 | P1 PENDENTE DE APLICAÇÃO | `organization_branding_history` ausente no `db:status` |
| Serviços não ISO | `src/service-operations.js`, `src/allocations.js`, `src/trainings.js` | 028, 029, 019–021 | P1 PENDENTE REMOTO | tabelas de 028/029 ausentes no `db:status` |
| UI/Design System | `src/design-system.js`, `src/ui.js` | não aplicável | PARCIAL | navegação derivada de permissões; validação remota dos perfis novos pendente |

## Migrations e estado remoto observável

Arquivos locais: `001` a `029` em `migrations/postgres/`.

| Migration | Estado observável | Motivo |
|---|---|---|
| 001–021 | NÃO CONFIRMADO INDIVIDUALMENTE | runner REST não expõe histórico do catálogo |
| 022–025 | TABELAS ACESSÍVEIS | reconhecidas via REST; isso não é histórico de aplicação |
| 026 | NÃO VERIFICÁVEL | altera policies do Portal e Storage; requer catálogo autenticado |
| 027 | PENDENTE | ausência de `organization_branding_history` |
| 028 | PENDENTE | ausência de tabelas de operação recorrente |
| 029 | PENDENTE | ausência de tabelas operacionais |

## Backlog priorizado

| ID | Prioridade | Classificação | Causa raiz | Correção necessária | Critério objetivo |
|---|---|---|---|---|---|
| MVP-P1-01 | P1 | pendente de migration/aplicação | papéis novos não cabem no constraint atual | migration versionada para perfis, escopos e usuários de teste | cada perfil autentica e passa rotas permitidas/proibidas |
| MVP-P1-02 | P1 | pendente de aplicação no Supabase | 027 não confirmada | aplicar 027 e consultar colunas, histórico, RLS e Storage | branding A/B persiste e isolamento passa |
| MVP-P1-03 | P1 | pendente de aplicação no Supabase | 028/029 ausentes | aplicar em ordem e validar FKs/RLS | serviços não ISO persistem após reload e isolam A/B |
| MVP-P1-04 | P1 | pendente de validação externa | RLS/Storage completos não são legíveis via REST | SQL Editor autenticado ou PostgreSQL seguro | `relrowsecurity`, policies, Storage e cruzamentos comprovados |
| MVP-P2-01 | P2 | pendente de credencial | login real dedicado não configurado | fornecer variáveis seguras sem registrar senhas | teste deixa de ser skip |
| MVP-P2-02 | P2 | pendente de validação | não há E2E próprio dos perfis novos | após P1-01, criar sessões independentes e executar matriz completa | menu, URL, CRUD, reload e logout por perfil |
| MVP-P3-01 | P3 | documentação histórica | documentos antigos descrevem fases passadas | referenciar este documento como fonte canônica | nenhum status histórico usado como aprovação |

## Riscos e próxima ação

Não está pronto para homologação ampla enquanto P1-01 a P1-04 estiverem abertos. O sucesso local não prova migration nem RLS remoto completo. Não usar Service Role Key para testar isolamento.

Próxima tarefa executável: aplicar e confirmar 027, 028 e 029 no Supabase `IntegraOne`, consultar o catálogo autenticado para 026, criar identidades independentes para os perfis novos e repetir a matriz de segregação.
