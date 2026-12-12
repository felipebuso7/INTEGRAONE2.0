# Validação UX/UI 03/03 — Matriz de fluxos

Data: 2026-11-26.

| Fluxo | Resultado | Causa/evidência |
|---|---|---|
| Login → Dashboard | Aprovado | E2E visual do login passou |
| Dashboard → Lead | Aprovado | Navegação comercial passou |
| Criar → editar → pesquisar → arquivar lead | Pendente por defeito | POST final do formulário recebe erro após interceptação/liberação da rota |
| Lead → Cliente → Contrato | Parcial | Proteções locais passam; E2E/fixture Monte ainda inconsistente |
| Contrato → Serviço → Projeto → Tarefa | Parcial | Backend e testes locais passam; browser completo pendente |
| Norma modelo → Implantação | Parcial | Snapshot e fases passam localmente; migrations 062–063 remotas não confirmadas |
| Tarefa → Agenda | Aprovado localmente | Integração protegida por `tests/implementations.test.mjs` |
| Documento → upload → análise → aprovação | Parcial | Storage privado e RLS remoto ainda não comprovados |
| Treinamento → evidências → medição | Parcial | Jornada local passa; E2E operacional completo pendente |
| Alocação → apontamento → ajuste → BM | Parcial | Regras locais passam; validação bilateral remota pendente |
| Medição → BM → prévia de e-mail | Parcial | Testes locais passam; provedor/ambiente remoto não confirmado |
| Portal → pendências → documentos → progresso | Parcial | Escopo local protegido; sessão/Storage remoto pendente |
| Logout → novo login | Aprovado em testes de integração | `tests/phase-6c-independent.test.mjs` |
