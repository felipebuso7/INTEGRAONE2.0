# UAT — Casos de teste do Integral One

Data da execução: 2026-11-30  
Ambiente: homologação local apontando para o Supabase configurado no `.env.e2e.local`  
Status: execução técnica automatizada; homologação humana ainda não realizada.

| ID | Perfil executor | Cenário | Resultado esperado | Evidência | Status |
|---|---|---|---|---|---|
| UAT-01 | Administrador | Login, dashboard, refresh e logout | Sessão, tenant, menu e dashboard persistem corretamente | `tests/e2e/*`, `tests/initialization.test.mjs` | Parcial — E2E remoto precisa ser repetido |
| UAT-02 | Comercial | Lead → cliente → contrato → serviço | Registros persistem e listagens relacionadas refletem a operação | `crm-contract.test.mjs`, `commercial-navigation.spec.mjs` | Parcial — fixture comercial disponível, E2E sofreu asserção antiga |
| UAT-03 | Consultor | Norma → implantação → tarefa → prazo | Estrutura versionada, atribuição e progresso persistem | `standards-implementations.spec.mjs` | Aprovado tecnicamente |
| UAT-04 | Gestor | Tarefa, projeto, Agenda e indicadores | Alterações refletem no projeto, Agenda e Dashboard | `projects.test.mjs`, `agenda.test.mjs`, `dashboard-metrics.test.mjs` | Parcial — Agenda remota bloqueada |
| UAT-05 | Financeiro | Medição → BM | Valores, competência e status são persistidos e autorizados | `measurements.test.mjs`, `measurements-real.spec.mjs` | Reprovado — fixture tentou selecionar tenant alheio |
| UAT-06 | Auditor | Consulta de documentos, evidências e histórico | Consulta somente no escopo autorizado | `documents.test.mjs`, `portal.test.mjs` | Aprovado tecnicamente |
| UAT-07 | Cliente | Portal, pendências, documentos e progresso | Cliente vê somente sua jornada e pode colaborar no escopo permitido | `portal.test.mjs` | Aprovado tecnicamente |
| UAT-08 | Todos | Treinamento e alocação | Execução incompleta bloqueia medição e ajustes exigem aprovação | `trainings.test.mjs`, `allocations.test.mjs` | Aprovado tecnicamente |
| UAT-09 | Todos | Acessibilidade e responsividade | Sem overflow, controles utilizáveis e navegação coerente | `geometric-audit.spec.mjs`, `ui-components-audit.spec.mjs` | Aprovado tecnicamente |

## Critério de execução humana

Cada perfil precisa repetir os cenários no navegador com credenciais independentes, confirmar o registro após recarregar e assinar a evidência. Os testes automatizados não substituem essa etapa.
