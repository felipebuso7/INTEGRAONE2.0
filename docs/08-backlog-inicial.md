# Integral One — Backlog inicial

| ID | Fase | Módulo | Descrição | Dependências | Prioridade | Risco | Critério de aceite | Teste necessário | Status |
|---|---|---|---|---|---|---|---|---|---|
| F0-001 | 0 | Repositório | Definir repositório oficial e baseline | Decisão de projeto | P0 | Alto | Código e documentação versionados | Clone limpo/revisão | BLOQUEADO |
| F1-001 | 1 | Toolchain | Criar esqueleto executável e scripts locais | F0-001, stack | P0 | Alto | Instalação, dev e build reproduzíveis | CI/build | CONFIRMADO FUNCIONAL |
| F1-002 | 1 | Ambiente | Definir variáveis, segredos e ambientes | F1-001 | P0 | Crítico | Sem segredo no bundle/log | Validação de configuração | PARCIAL |
| F1-003 | 1 | Banco | Criar schema base e migrations seguras | F1-001 | P0 | Crítico | Migrações aplicam e rollback é conhecido | Migration/integridade | CONFIRMADO FUNCIONAL |
| F1-004 | 1 | Auth | Implementar cadastro, login, logout, sessão e recuperação | F1-002, F1-003 | P0 | Crítico | Fluxos autenticados e erros corretos | E2E auth | PARCIAL |
| F1-005 | 1 | Tenancy/RBAC | Organizações, membros, papéis e permissões | F1-003, F1-004 | P0 | Crítico | Acesso autorizado e negado corretamente | API/RLS/E2E | PARCIAL |
| F1-006 | 1 | Segurança | Aplicar escopo e auditoria | F1-005 | P0 | Crítico | Acesso cruzado bloqueado | Testes SQL/RLS/E2E | PARCIAL |
| F1-007 | 1 | Qualidade | Erros, request ID, logs e testes básicos | F1-001–F1-006 | P1 | Alto | Falhas observáveis sem segredos | Unit/integration | CONFIRMADO FUNCIONAL |
| F2-001 | 2 | CRM | Prospect, oportunidade, atividade e follow-up | F1 concluída | P1 | Alto | Persistência e filtros tenant-scoped | E2E CRM | NÃO INICIADO |
| F2-010 | 2 | CRM | Migration PostgreSQL de leads, atividades e transferências | F1 RLS, DATABASE_URL | P1 | Crítico | Migration aplicada e RLS testado em dois tenants | SQL/RLS | PARCIAL |
| F2-011 | 2 | CRM | Validação e repositório SQL de leads/atividades | F2-010 | P1 | Crítico | CRUD e carteira persistem no PostgreSQL | Integração/E2E | PARCIAL |
| F2-002 | 2 | Propostas | Itens, versões, aceite e conversão idempotente | F2-001, catálogo | P1 | Alto | Repetição não duplica | E2E conversão | NÃO INICIADO |
| F3-001 | 3 | Clientes | Cliente, contatos e histórico comercial | F2-002 | P1 | Médio | Conversão preserva histórico | Integração/E2E | NÃO INICIADO |
| F3-002 | 3 | Contratos | Catálogo, LPU, contratos e snapshots de preço | F3-001 | P1 | Alto | Preço histórico não muda | Unit/E2E | NÃO INICIADO |
| F4-001 | 4 | Operação | Projetos, tarefas, equipe e agenda | F3-002 | P1 | Médio | Progresso vem de dados reais | E2E projeto | NÃO INICIADO |
| F5-001 | 5 | Normas/portal | Templates, evidências, documentos e portal externo | F4-001, storage | P1 | Crítico | Cliente vê somente escopo compartilhado | E2E portal/RLS | NÃO INICIADO |
| F6-001 | 6 | Financeiro | Medições e aprovação | F3-002, F4-001 | P2 | Alto | Histórico e autorização preservados | API/E2E | NÃO INICIADO |
| F7-001 | 7 | Homologação | Regressão, acessibilidade, performance e go-live | Todas as fases | P0 | Crítico | Checklist aprovado com evidências | E2E/smoke | NÃO INICIADO |

## Convenções

`P0` bloqueia login, segurança ou uso básico; `P1` bloqueia o fluxo principal; `P2` causa risco/inconsistência relevante; `P3` é melhoria não bloqueadora. `BLOQUEADO` nesta Fase 0 significa que a definição do repositório/stack ainda precisa ser tomada; não indica falha de uma implementação inexistente.
