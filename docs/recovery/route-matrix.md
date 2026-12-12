# Route Matrix — Integral One 2.0

Data: 2026-11-28  
Fonte: navegação agrupada em `src/server.js`/`src/global-navigation.js`, componentes UI e rotas registradas.

| Módulo/menu | Seção/rota de UI observada | Backend principal | Permissão esperada | Estado da evidência |
|---|---|---|---|---|
| Dashboard | `account` / `/dashboard` | `/api/dashboard/summary`, sessões e consultas de módulos | `data.read` e escopos derivados | Implementado localmente; métricas remotas não homologadas |
| Leads | `leads` | `/api/crm/leads`, atividades, transferência, conversão e arquivo | `crm.leads.*` | Persistido localmente; E2E remoto completo pendente |
| Clientes | `customers` | `/api/crm/customers`, contatos | `crm.customers.*` | Persistido localmente; isolamento remoto pendente |
| Contratos | `contracts` | `/api/contracts` | `contracts.*` | Persistido localmente; migrations/RLS remotos pendentes |
| Catálogo/LPU | `lpu` | `/api/catalog/categories`, `/api/catalog/services` | `catalog.services.*` | Implementado localmente |
| Serviços operacionais | `serviceOperations` | `/api/service-operations`, `/api/execution-models`, `/api/service-executions` | `service_operations.*` | Parcial; fora do MVP original |
| Projetos e tarefas | `projects` | `/api/projects`, `/api/teams` | `projects.*` | Implementado localmente; auditoria/schema remoto pendente |
| Agenda | `agenda` | `/api/agenda/*` | `agenda.*` | Implementado localmente; validação remota pendente |
| Documentos/GED | `documents` | `/api/documents/*` | `documents.*` | Parcial; Storage/RLS não confirmados |
| Treinamentos | `training` | `/api/trainings/*`, medição | `training.*` | Parcial; evolução fora do MVP original |
| Alocações | `allocations` | `/api/allocations/*` | `allocation.*` | Parcial; evolução fora do MVP original |
| Medições | `measurements` | `/api/measurements/*` | `measurements.*` | Parcial; fluxo financeiro remoto não aprovado |
| Normas modelo | `standards` | `/api/standards/*` | `standards.*` | Estrutura local persistida e testada |
| Implantações ISO | `implementations` | `/api/implementations/*` | `implementations.*` | Snapshot/tarefas/progresso locais; UAT remoto pendente |
| Portal | rota `/portal` e `/api/portal/*` | portal, documentos, eventos, tarefas, evidências | sessão externa e escopo do cliente | Parcial; perfis/Storage remotos pendentes |
| Administração | `organization`, `members`, `roles`, `branding`, `security`, `auditAdmin` | `/api/organizations/*`, `/api/admin/*`, `/api/audit` | permissões administrativas | Implementado localmente; matriz bilateral pendente |

## Verificações de navegação

- A navegação é agrupada por visão geral, comercial, clientes/contratos, catálogo/serviços, operação, gestão ISO e administração.
- O menu deriva de permissões retornadas pela sessão/catalogo de permissões; a ocultação visual não substitui a autorização de backend.
- A rota de cada módulo é materializada por `activeSection`/composição da aplicação, não por páginas React independentes.
- Risco estrutural: scripts de navegação e UI usam timers/observadores para reconciliar montagem; deve ser validado no navegador sob rede lenta, embora não tenha sido alterado nesta etapa.

## Defeitos/limitações de rota a retestar

| Prioridade | Reprodução | Impacto | Arquivos prováveis |
|---|---|---|---|
| P1 | Executar a suíte E2E de rotas completa com sessões configuradas | Execução anterior teve falhas/instabilidade em varredura longa | `tests/e2e/*`, `src/server.js`, `src/ui.js` |
| P1 | Abrir diretamente módulos após refresh com schema remoto incompleto | Pode gerar 503/estado vazio legítimo ou enganoso | módulos de domínio e migrations 061–065 |
| P2 | Trocar rapidamente de seção durante chamadas assíncronas | Risco de estado antigo/renderização parcial | `src/global-navigation.js`, scripts UI e Dashboard |
