# API Matrix — Integral One 2.0

Data: 2026-11-28  
Escopo: inventário estático de endpoints registrados; não é aprovação de execução remota.

| Domínio | Endpoints observados | Persistência/controle |
|---|---|---|
| Auth | `/api/auth/register`, `/login`, `/logout`, `/session`, `/password-change`, `/password-reset/request` | Supabase Auth + cookie HttpOnly; sessão/perfil/tenant no servidor |
| Organizações | `/api/organizations`, `/:id`, `/active`, `/members` | associação à organização e permissões |
| CRM | `/api/crm/leads`, atividades, transferência, conversão, clientes, contatos, archive/restore | Supabase REST com `organization_id` derivado |
| Administração | `/api/admin/members`, perfis e arquivo; `/api/audit`; `/api/permissions` | permissão administrativa e auditoria |
| Catálogo | `/api/catalog/categories`, `/services`, histórico e archive | LPU e versões |
| Contratos | `/api/contracts`, `/:id`, archive | cliente, itens e RPC de cálculo/integração |
| Projetos | `/api/projects`, `/teams`, tarefas e membros | projeto, tarefa, histórico e escopo |
| Normas | `/api/standards`, fases/nodes, duplicate/archive | modelo hierárquico, tenant e versionamento |
| Implantação | `/api/implementations`, itens, tarefas, perguntas, evidências, não conformidades e planos | snapshot, progresso, Storage/metadata |
| Agenda | `/api/agenda/calendars`, events, history, rites e criação a partir de tarefas/itens | eventos, vínculos, status e histórico |
| Documentos | `/api/documents`, versions, approve, archive, download | Storage privado esperado; não confirmado remotamente |
| Portal | `/api/portal/login`, session, projects, implementations, tasks, documents, evidence, comments, events e approvals | sessão externa e escopo por projeto/cliente |
| Treinamento | `/api/trainings`, journey, classes, participants, evidences, close, measurement | modelo operacional especializado; fora do MVP original |
| Alocação | `/api/allocations`, attendance, absence, occurrence, adjustments, approve/reject | apontamentos e créditos; fora do MVP original |
| Medições/BM | `/api/measurements`, entries, adjustments, submit/review/close, `/api/bulletins` PDF/email | fechamento financeiro parcial |
| Dashboard | `/api/dashboard/summary` e consultas de módulos | contagens e progresso dependem das fontes remotas |

## Contrato de erro observado

O servidor gera respostas JSON com mensagem e `requestId`; há tratamento para 400, 401, 403, 404, 409, 413, 500 e 503 em diferentes camadas. A confirmação de cada código no ambiente publicado ainda não foi feita.

## Riscos de contrato

- A especificação original recomenda `/api/v1/{resource}` e envelopes uniformes `{data, meta}`; o código atual usa `/api/...` e formatos legados por módulo.
- Há composição de rotas por spread de vários objetos em `src/server.js`; chaves repetidas podem ser sobrescritas pela ordem de composição e devem ser tratadas como risco de manutenção.
- O endpoint REST disponível não é suficiente para validar autorização SQL, RLS, constraints e Storage.
- Alguns módulos retornam estado “indisponível” quando tabela/migration não existe; isso é correto como falha controlada, mas bloqueia aprovação funcional.
