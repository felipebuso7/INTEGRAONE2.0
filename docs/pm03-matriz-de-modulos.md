# PMO 03 — Matriz de módulos

**Data:** 2026-11-20  
**Convenção:** “local” significa coberto por código/teste; “remoto” só é confirmado quando `db:status` e E2E autenticado comprovam.

| Domínio | Usuário/objetivo | Código, dados e dependências | Estado real | Prioridade |
|---|---|---|---|---|
| Autenticação/sessão | todos; entrar e manter sessão | `src/server.js`, Auth/Supabase | local funcional; transição E2E depende ambiente | P0 |
| Tenants/organizações | admin; separar dados | migrations 001/008/010, contexto ativo | local; A/B não aprovado | P0 |
| Usuários | admin; governar acesso | `organization_members`, perfis 005/031 | parcial; identidades independentes pendentes | P0 |
| Perfis/permissões | todos; least privilege | `src/security.js`, 031 | matriz local; RLS remoto pendente | P0 |
| Dashboard | diretoria/perfis; orientar ação | shell e scripts de conta/dashboard | parcial; números/remoto precisam prova | P1 |
| CRM/leads | comercial; prospectar e acompanhar | `server.js`, migrations 002/038/041 | localmente funcional; E2E A/B bloqueado | P1 |
| Atividades comerciais | comercial; registrar histórico | `lead_activities`, validações CRM | local | P1 |
| Clientes/contatos | comercial/operação; base autorizada | migrations 003/004/015 | local; escopo remoto pendente | P1 |
| Serviços/LPU | admin/comercial; catálogo e preço | 007/019/032, rotas catalog | local; migration 032 pendente | P1 |
| Contratos | comercial/financeiro; formalizar serviço | 017/045/052/054, `contracts.js` | parcial; remote chain pending | P0 |
| Projetos | gestor; executar contrato | 014/033, `projects.js` | local; RLS remoto pending | P1 |
| Tarefas | gestor/consultor; prazos | `project_tasks`, implementation tasks | parcial; agenda linkage local | P1 |
| Agenda | perfis; compromissos e ritos | 022/036/057/058, `agenda.js` | local static; remote pending | P0 |
| Ritos | consultor/cliente; jornada ISO | event `ritual`, history, implementation | local code; migration 058 pending | P1 |
| Normas | admin; modelo reutilizável | 013/018/043/053 | local code; remote pending | P1 |
| Requisitos | admin/consultor/cliente; responder | standard/implementation items | local code; portal/RLS pending | P1 |
| Implantação ISO | consultor; aplicar snapshot | 016/043/052/054/056 | local code/test; remote pending | P0 |
| Portal | cliente; acompanhar jornada | 024/051/055, `portal.js` | partial; identity/Storage pending | P0 |
| GED | operação/cliente; evidências | 023/026/034, `documents.js` | local code; Storage/RLS pending | P0 |
| Treinamentos | operacional; executar turma | 020/044/048/049, `trainings.js` | local tests; remote pending | P1 |
| Alocações | operacional; alocar técnicos | 021/042/050/051, `allocations.js` | local tests; remote pending | P1 |
| Obras/departamentos | operação; escopo de alocação | alocação e contexto | parcial; entity boundaries need confirmation | P2 |
| Apontamentos | gestor/cliente; validar realizado | 042/051, attendance UI | local code; remote pending | P1 |
| Ocorrências | operação; explicar desvios | attendance/adjustments | local code; remote pending | P1 |
| Medições | financeiro; fechar competência | 025/049/051, `measurements.js` | local tests; remote pending | P0 |
| BM | financeiro; formalizar valor | 040/049/051, `bulletins.js` | local PDF path; remote pending | P0 |
| Fechamento financeiro | financeiro; concluir período | measurements/BM state machine | partial; complete E2E pending | P0 |
| PDFs | financeiro; gerar documento | bulletin/PDF code | local path; visual/provider validation pending | P1 |
| E-mail | financeiro; preparar/enviar | provider-dependent | prévia local; envio real não validado | P1 |
| Integrações futuras | diretoria/financeiro; fiscal/Mega/Harpix | roadmap only | ausente/planejado | P3 |
| Auditoria | admin/auditor; rastrear | audit events/history | parcial; remote function mismatch documented | P0 |
| Identidade visual | todos; confiança | `components/ui`, brand assets | local visual evidence | P2 |
| Responsividade | todos; operar em telas menores | UI scripts/e2e historical | parcialmente comprovada | P1 |
| Observabilidade | suporte/tech; diagnosticar | requestId/logs, no full telemetry | parcial | P2 |
| Segurança | todos; proteger dados | security.js, tenant guards | local rules; remote proof pending | P0 |
| RLS | banco; enforcement | policies across migrations | declarado, não confirmado na cadeia final | P0 |
| Histórico/rastreabilidade | todos; preservar decisões | audit/history tables | local coverage broad; remote pending | P0 |

