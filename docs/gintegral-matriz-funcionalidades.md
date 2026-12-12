# Matriz de prontidão funcional

Legenda: `local` significa que há código e teste local; `remoto pendente` significa que a evidência no Supabase/homologação não existe ou falhou.

| Módulo | Frontend/API | Banco/migration | Persistência/E2E | RLS/isolamento | Estado |
|---|---|---|---|---|---|
| Login, sessão e logout | implementado | existente | local validado | remoto parcial | parcialmente implementado |
| Organizações e usuários | implementado | migrations existentes | E2E administrativo instável | Tenant A/B não comprovado | pendente P0 |
| Perfis e permissões | catálogo e guards locais | chaves legadas persistidas | perfis independentes ausentes | não aprovado bilateralmente | pendente P0 |
| Leads e atividades | implementado | existente | fluxos locais/E2E parcial | não aprovado remotamente | parcialmente validado |
| Clientes e contatos | implementado | existente | local/E2E parcial | não aprovado remotamente | parcialmente validado |
| LPU e serviços | implementado | existente | E2E local com isolamento não aprovado | remoto parcial | parcialmente validado |
| Contratos | implementado | existente | cálculo e CRUD cobertos localmente | remoto parcial | parcialmente validado |
| Projetos e equipes | implementado | 033 dependente | E2E bloqueado por 503 | não aprovado | P1 bloqueado |
| Tarefas e progresso | implementado | 033/035 dependente | E2E bloqueado por dependência operacional | não aprovado | P1 bloqueado |
| Agenda | implementado | 036/`calendar_agendas` pendente | POST 503 | não aprovado | P1 bloqueado |
| OneIT/serviços operacionais | parcial | 029/032 ausentes | não validado remoto | não aprovado | P1 bloqueado |
| GED/Portal | parcial | Storage/policies não confirmados | Portal E2E falha por escopo | não aprovado | P0/P1 pendente |
| Normas/implantações | implementado localmente | projetos dependentes | E2E falha com projeto 503 | não aprovado | P1 bloqueado |
| Medições/boletins | parcial | dependente de projetos/serviços | E2E falha em associação 503 | não aprovado | P1 bloqueado |
| PDF | parcial | sem confirmação de geração real | não validado | não aplicável | P1 pendente |
| E-mail | integração não confirmada | provedor/configuração pendente | não validado | não aplicável | P1 externo |
| Dashboard/UI | implementado localmente | não altera regra | regressão visual 2/2 aprovada | escopo remoto pendente | P2 parcialmente validado |

## Migrations críticas

| Migration | Finalidade | Local | Remoto | Ação |
|---|---|---|---|---|
| 029 | serviços operacionais não ISO | presente | não confirmado/ausente | aplicar pelo runner/CLI autenticado |
| 032 | tabelas operacionais seguras | presente | pendente; quatro tabelas ausentes | aplicar e confirmar RLS/policies |
| 033 | dependências/histórico de tarefas | presente | tabelas vistas, fluxos ainda 503 | investigar aplicação, query e RLS |
| 034 | policies de Storage | presente | não confirmado | validar com usuário autenticado |
| 035 | eventos/histórico de projeto | presente | não confirmado integralmente | confirmar schema e RLS |
| 036 | agenda | presente | `calendar_agendas` não encontrada em evidência anterior | aplicar/verificar e repetir agenda |
| 037 | onboarding | presente | persistência não confirmada | aplicar/verificar antes de homologar |

Nenhuma migration foi aplicada remotamente nesta execução, pois não há CLI/`psql`/`DATABASE_URL` ou sessão administrativa de migração disponível. Não foi usado Service Role para validar RLS.
