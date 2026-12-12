# Mapa de módulos e dependências

## Hierarquia

1. **Fundação:** autenticação, sessão, organização ativa, usuários, perfis, permissões, auditoria.
2. **Comercial:** leads, atividades, follow-ups, clientes e contatos.
3. **Catálogo:** categorias, serviços/LPU, preços e modelos de execução.
4. **Contratos:** contratos, itens de contrato, vigência, responsáveis e histórico.
5. **Operação:** projetos, equipes, tarefas, dependências, agenda e progresso.
6. **Conhecimento e entrega:** normas, implantações, requisitos, GED, evidências e Portal.
7. **Medição:** competências, atividades, medições, boletins e comunicação.
8. **Transversal:** branding por tenant, logs, observabilidade, testes e deploy.

## Matriz de dependências

| Domínio | Entidades/migrations principais | Backend/UI | Dependências |
|---|---|---|---|
| Fundação | organizations, organization_members, profiles, audit events; 001, 005, 006, 008, 009, 031, 033 | `server.js`, `security.js`, UI shell/admin | Supabase Auth, sessão e RLS |
| CRM | leads, lead activities, customers, contacts; 002–004, 015 | `src/crm*`, `src/server.js`, `phase2.js` | Fundação |
| Catálogo | service categories/services/prices; 007, 019 | catalog/service modules | Fundação |
| Contratos | contracts/contract items; 017 | `contracts.js`, `contracts-ui.js` | Clientes + LPU |
| Projetos | projects, teams, team_members, tasks, dependencies/history; 014, 033 | `projects.js`, `projects-ui*.js` | Contrato + serviço + auditoria remota |
| Agenda | calendar events/participants; 022 | `agenda.js`, `agenda-ui*.js` | Projeto/tarefa + permissões |
| Normas/ISO | standards, implementations, requirements; 013, 016, 018 | `standards.js`, `implementations.js` | Projeto + documentos |
| GED/Portal | documents, versions, portal memberships; 023, 024, 026 | `documents.js`, `portal.js` | Storage privado + RLS + cliente |
| Operações não ISO | models, operations, indicators/routes/tasks/docs; 028, 029, 032 | `service-operations.js` | Contrato + Storage + 032 remoto |
| Medições | measurements/competencies; 025 | `measurements.js` | Operação + projeto + perfis |
| Branding | organization branding; 027 | `branding.js` | Organização + RLS |
| Treinamentos/alocações | training and allocation tables; 020, 021 | `trainings.js`, `allocations.js` | Clientes/projetos + perfis |

## Rotas de domínio observadas

As rotas são `/api/auth/*`, `/api/organizations/*`, `/api/admin/*`, `/api/crm/*`, `/api/catalog/*`, `/api/contracts/*`, `/api/projects/*`, `/api/agenda/*`, `/api/documents/*`, `/api/portal/*`, `/api/standards/*`, `/api/implementations/*`, `/api/trainings/*`, `/api/allocations/*`, `/api/measurements/*` e `/api/service-operations/*`. O inventário de cada método deve ser mantido próximo ao código; este mapa descreve dependências, não substitui contrato de endpoint.

