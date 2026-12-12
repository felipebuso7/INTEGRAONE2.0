# Validação UX/UI 03/03 — Matriz de telas

Data: 2026-11-26  
Ambiente: local, `http://localhost:3000`, com Supabase REST configurado.

| Área | Objetivo/ação principal | Estado | Evidência |
|---|---|---|---|
| Login | Entrar e recuperar acesso | Aprovado visualmente no E2E | `tests/e2e/visual-bugfix.spec.mjs` |
| Dashboard | Próxima ação, pendências e acessos | Validado por testes locais; E2E completo pendente | `tests/endpoint-audit.test.mjs` |
| Leads | Listar e criar lead | Defeito reproduzido no E2E de submissão | `tests/e2e/crm-leads-form.spec.mjs` |
| Clientes | Listar, consultar e editar | Parcial; E2E de fluxo completo depende da suíte geral | `tests/crm-contract.test.mjs` |
| Contratos | Vincular cliente, serviços e medições | Parcial; overflow e fixture Monte pendentes | `tests/e2e/contracts-crud.spec.mjs` |
| Projetos/Tarefas | Operar projeto e progresso | Validado localmente; E2E completo pendente | `tests/projects.test.mjs` |
| Normas/Implantações | Modelo, snapshot e jornada ISO | Validado localmente; schema remoto 062–063 pendente | `tests/standards.test.mjs`, `tests/implementations.test.mjs` |
| Agenda | Calendário, eventos e ritos | E2E funcional existente; regressão visual aprovada | `tests/e2e/agenda-real.spec.mjs` |
| GED/Portal | Documentos e escopo do cliente | Validado por testes locais; Storage/RLS remoto não confirmado | `tests/documents.test.mjs`, `tests/portal.test.mjs` |
| Treinamentos/Alocações | Execução e apontamentos | Validado localmente; E2E operacional completo pendente | `tests/trainings.test.mjs`, `tests/allocations.test.mjs` |
| Medições/BM | Fechamento e preparação financeira | Validado localmente; confirmação remota pendente | `tests/measurements.test.mjs` |

## Classificação

- Aprovado: evidência de navegador ou teste automatizado correspondente.
- Parcial: há proteção local, mas falta prova E2E, remota ou de escopo.
- Bloqueado: a execução não pode ser concluída sem recurso externo ou fixture válida.
