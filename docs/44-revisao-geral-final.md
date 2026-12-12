# Revisão geral final — Integral One V2

Data: 2026-11-17

## Resumo executivo

O projeto possui backend Supabase-only no runtime, autenticação, tenancy básica, CRM, conversão de lead e clientes no código. A consulta REST real confirma as entidades de fundação/CRM/cliente, mas retorna 404 para LPU, contratos, projetos, normas, documentos e implantação. A validação real de login/RLS/E2E não foi concluída nesta rodada por credenciais E2E ausentes; o navegador também não pôde ser usado devido à política de acesso do Chrome.

Resultado: **não pronto para homologação ou produção**.

## Funcionalidades

| Módulo | Estado | Evidência |
|---|---|---|
| Usuários | PARCIAL | Código e tabelas remotas existem; login real atual foi ignorado por credenciais ausentes |
| Perfis | PARCIAL | Papéis em `organization_members`; catálogo não é configurável/persistido como entidade própria |
| Permissões | PARCIAL | `src/security.js` e backend aplicam permissões; RLS remoto completo não confirmado |
| Tenants | PARCIAL | organizações/membros/tenant ativo retornam 200; isolamento bilateral atual não foi reexecutado |
| Autenticação | PARCIAL | Supabase Auth real no código; logout, sessão e expiração não foram comprovados nesta rodada |
| CRM/leads | PARCIAL | tabelas e endpoints remotos existem; fluxo real atual não foi reexecutado |
| Atividades/follow-ups | PARCIAL | migration e endpoints locais/remotos do CRM existem; E2E atual pendente |
| Clientes/contatos | PARCIAL | tabelas remotas existem; permissões/RLS remotos não foram confirmados por SQL |
| Serviços/LPU | BLOQUEADO | `service_categories`, `services` e `service_price_history` retornam 404 |
| Contratos | PENDENTE | sem tabelas, migrations ou endpoints |
| Projetos | PARCIAL | código e migration `014` existem; tabelas remotas retornam 404 |
| Tarefas | PARCIAL | código local e cálculo de progresso existem; tabela remota retorna 404 |
| Normas/templates | PARCIAL | código e migration `013` existem; tabelas remotas retornam 404 |
| Implantação ISO | PENDENTE | sem tabelas, endpoints ou fluxo persistente |
| Agenda/documentos | PENDENTE | sem tabelas, endpoints ou migrations |

## Validação técnica

- `npm test`: 37 aprovados, 1 ignorado por credenciais reais ausentes.
- lint: aprovado.
- typecheck: aprovado.
- build: aprovado.
- healthcheck Supabase: HTTP 200.
- E2E Playwright: 2 cenários ignorados por credenciais ausentes.
- Busca de migrations destrutivas: nenhuma ocorrência encontrada.
- SQLite no runtime: não encontrado; existe apenas adaptador PostgreSQL não importado e documentação legada sobre `DATABASE_URL`/`DIRECT_URL`.
- Secrets: arquivos locais estão no `.gitignore`; nenhum secret foi incluído no relatório.
- Console, rede e fluxo visual completo: não confirmados nesta rodada.

## Pendências

| ID | Módulo | Gravidade | Causa | Arquivo/migration | Impacto | Correção/teste necessário | Dependência |
|---|---|---:|---|---|---|---|---|
| FINAL-001 | Supabase/migrations | P1 | Migrations `007`, `008`, `013`, `014` e `015` não confirmadas remotamente | `migrations/postgres/007`, `008`, `013`, `014`, `015` | Tabelas e RLS ausentes | Aplicar no projeto correto e consultar catálogo SQL/policies | SQL Editor/credencial administrativa |
| FINAL-002 | Contratos | P1 | Não existem tabelas, endpoints ou migrations | ausência no projeto | Quebra Lead → Cliente → Serviço → Contrato | Implementar módulo e E2E persistente | decisão/desenvolvimento futuro |
| FINAL-003 | Agenda/documentos/ISO | P1 | Não existem entidades persistentes | ausência no projeto | Integração final incompleta | Implementar em fases próprias | escopo futuro |
| FINAL-004 | Auth/RLS/E2E | P1 | Credenciais E2E ausentes; browser bloqueado | `tests/e2e`, `tests/phase-6c-independent.test.mjs` | Login, isolamento e desativação não comprovados nesta rodada | Executar com dois usuários reais e SQL/RLS real | credenciais/canal navegador |
| FINAL-005 | Perfis/permissões | P2 | Permissões são constantes em `src/security.js` | `src/security.js` | Administração não é configurável pelo tenant | Persistir catálogo e testar CRUD administrativo | decisão de produto |
| FINAL-006 | Configuração | P2 | `src/crm/postgres-pool.js` não é usado; README ainda orienta `DATABASE_URL`/`DIRECT_URL` | `src/crm/postgres-pool.js`, `README.md` | Confusão operacional sobre arquitetura | Remover ou marcar legado e alinhar documentação | decisão técnica |
| FINAL-007 | Testes | P2 | E2E cobre somente administração/tenancy, não a jornada completa | `tests/e2e/admin-tenancy.spec.mjs` | Regressões entre módulos podem passar despercebidas | Criar E2E vertical após migrations reais | banco e credenciais |
| FINAL-008 | UX/observabilidade | P3 | Console, rede e responsividade não foram inspecionados no navegador nesta rodada | UI/Chrome | Risco de problemas visuais não detectados | Inspeção visual e de rede | navegador disponível |

## Falhas críticas e riscos

- Não há P0 reproduzido nesta revisão, mas existem quatro P1 abertos.
- Risco de homologação: REST 404 para módulos definidos no escopo.
- Risco de produção: RLS remoto, constraints e migrations não confirmados.
- Risco funcional: ausência de contratos impede o fluxo comercial completo.
- Risco de segurança: isolamento real não foi revalidado nesta rodada.

## Recomendação

**NÃO PRONTO.** Aplicar e verificar as migrations no Supabase, disponibilizar credenciais E2E seguras, reexecutar RLS bilateral e somente então avaliar contratos e integrações restantes.
