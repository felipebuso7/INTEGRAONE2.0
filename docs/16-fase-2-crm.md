# Integral One V2 — Fase 2: CRM

## Estado

`FASE 2 PARCIAL — código e testes preparados; validação real bloqueada por credencial PostgreSQL/Supabase ausente`.

## Implementado

- Validação de leads e atividades em `src/crm/validation.js`.
- Repositório SQL preparado em `src/crm/postgres-repository.js`, sempre recebendo `organizationId` do contexto autenticado e aplicando escopo de carteira.
- Pool PostgreSQL lazy em `src/crm/postgres-pool.js`; sem `DATABASE_URL` as rotas retornam `503 BLOQUEADO`, sem fallback.
- Endpoints preparados para listagem, criação, detalhe, edição, arquivamento, atividades e transferência.
- Tela de Leads preparada para exibir dados do endpoint real; sem banco configurado ela exibe bloqueio operacional.
- Migration PostgreSQL `migrations/postgres/002_crm.sql`.
- Testes de contrato e estrutura em `tests/crm-contract.test.mjs`.
- Nenhuma tabela CRM foi adicionada ao SQLite local.

## Confirmado

- 10/10 testes automatizados passaram.
- lint, typecheck e build passaram.
- validações rejeitam contato ausente, e-mail inválido, valor negativo, etapa/status inválidos e atividade inválida.
- migration contém tabelas, constraints, índices e policies RLS esperadas.
- busca da aplicação não encontrou mocks/fallbacks usados como fonte de dados.

## Não confirmado

- conexão PostgreSQL/Supabase;
- execução da migration real;
- RLS com Tenant A/Tenant B;
- endpoints HTTP e UI CRM ligados ao banco real;
- persistência de lead/atividade após recarregar;
- E2E real do fluxo comercial.

## Bloqueio objetivo

`BLOQUEIO EXTERNO — credencial PostgreSQL/Supabase ausente`.

Também não há `psql`, Docker, Supabase CLI ou `DATABASE_URL`. Não foi criado dado comercial falso, não foi executado E2E simulado e não foi declarada funcionalidade pronta.

## Próxima ação

Configurar PostgreSQL/Supabase de homologação e então conectar o repositório ao serviço HTTP, executar as migrations, testar RLS com dois tenants e só depois expor a tela de Leads. A recuperação de e-mail continua uma pendência independente da Fase 1C.
