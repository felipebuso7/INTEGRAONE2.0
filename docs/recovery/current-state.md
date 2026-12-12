# Current State — Integral One 2.0

Data: 2026-11-28  
Base: código local, migrations locais, scripts, testes e status do Supabase observável sem expor segredos.

## Verificações executadas

| Verificação | Resultado | Limite da evidência |
|---|---|---|
| `npm run lint` | Aprovado | Qualidade estática local |
| `npm run typecheck` | Aprovado | Tipos/sintaxe local |
| `npm run build` | Aprovado | Não prova persistência nem segurança remota |
| `npm test` | 118 aprovados, 0 falhas, 0 ignorados | Suíte local; não substitui UAT remoto |
| `npm audit` | 0 vulnerabilidades reportadas | `@axe-core/playwright` possui atualização 4.14.0→4.14.1 disponível |
| `npm run env:check` | REST 200 | Não prova catálogo PostgreSQL ou RLS |
| `npm run db:status` | 001–060 confirmadas pelo histórico disponível; 061 divergente; 062–063 ausentes/não confirmadas; 064–065 não verificáveis | Histórico remoto incompleto |
| `npm run db:verify` | Bloqueado | `DATABASE_URL` ausente; CLI/psql também ausentes |

## Arquitetura observada

- Servidor Node em `src/server.js`, com módulos de domínio para CRM, contratos, projetos, normas, implantações, agenda, documentos, portal, treinamentos, alocações, medições, boletins e branding.
- APIs registradas em rotas `/api/auth`, `/api/organizations`, `/api/admin`, `/api/crm`, `/api/catalog`, `/api/contracts`, `/api/projects`, `/api/agenda`, `/api/documents`, `/api/portal`, `/api/standards`, `/api/implementations`, `/api/trainings`, `/api/allocations`, `/api/measurements` e operações relacionadas.
- 65 migrations locais em `migrations/postgres/`.
- Interface montada por HTML/scripts server-rendered e módulos UI compartilhados; existem camadas históricas e patches de UI, o que aumenta o risco de regressão visual e de composição.
- Persistência operacional prevista no Supabase REST com token de usuário; aplicação de DDL depende do runner PostgreSQL e `DATABASE_URL`.

## Estado por domínio

| Domínio | Classificação atual | Evidência/limitação |
|---|---|---|
| Login, sessão e logout | Persistida e funcional localmente | Testes de inicialização e auth aprovados; E2E remoto completo não aprovado |
| Tenants, perfis e permissões | Backend parcial / bloqueado externamente | Regras e testes locais existem; RLS remoto e perfis independentes não confirmados |
| CRM, leads, clientes e contatos | Persistida e funcional localmente | Testes locais cobrem CRUD, conversão e arquivamento; falta prova bilateral remota |
| Catálogo/LPU e contratos | Persistida e funcional localmente | Cálculos e vínculos cobertos; schema remoto completo não confirmado |
| Projetos, tarefas e progresso | Backend parcial | Código e testes existem; dependências de migrations, auditoria e ambiente remoto ainda abertas |
| Normas e implantações ISO | Persistida e funcional localmente | Modelo, fases, snapshot, tarefas e progresso possuem cobertura local; fluxo de navegador remoto não aprovado |
| Agenda e ritos | Frontend/backend parcial | Código e testes locais existem; aplicação das migrations e isolamento remoto não confirmados |
| GED, documentos e Storage | Frontend/backend parcial | Rotas e testes existem; bucket/policies privadas não confirmados remotamente |
| Portal do cliente | Frontend/backend parcial | Escopo e rotas existem; UAT com clientes independentes não comprovado |
| Treinamentos | Frontend/backend parcial | Migrations e jornada locais existem; não é MVP original e não está homologado remotamente |
| Alocações | Frontend/backend parcial | Migrations e rotas locais existem; não é MVP original e não está homologado remotamente |
| Medições e boletins | Frontend/backend parcial | Código e testes locais existem; fechamento financeiro real não aprovado |
| PDF/e-mail | Planejado/parcial | Há geração/preparação em código, mas não há evidência de provedor e envio real aprovado |
| Dashboard | Frontend parcial | Métricas têm cobertura local; origem remota e consistência em UAT ainda precisam de confirmação |

## Estado de produção

Não liberado. Não há destino de deploy confirmado, smoke test publicado, schema remoto completamente verificado, backup/restauração comprovados ou rollback executado.
