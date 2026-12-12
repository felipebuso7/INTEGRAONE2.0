# Integral One — Fase 1: Fundação técnica

> **Documento histórico:** a Fase 1 originalmente usou SQLite local. O runtime atual do Integral One V2 não usa SQLite e se conecta ao Supabase via REST; as limitações registradas abaixo são históricas daquela fase.

## Objetivo

Criar uma base local persistente e testável para identidade, sessões, organizações, papéis, permissões, tenancy e auditoria, sem implementar CRM ou qualquer módulo de negócio.

## Arquivos alterados/criados

- `package.json`, `tsconfig.json`.
- `src/server.js`, `src/db.js`, `src/security.js`.
- `migrations/001_foundation.sql`.
- `scripts/migrate.mjs`, `scripts/typecheck.mjs`, `scripts/lint.mjs`, `scripts/build.mjs`.
- `tests/foundation.test.mjs`.
- `docs/07-decisoes-arquiteturais.md`, `docs/08-backlog-inicial.md`.

## Migration

`001_foundation.sql` cria, sem `DROP`, as tabelas de usuários, organizações, membros, associação de organização ativa, sessões, tokens de recuperação e auditoria, além de índices e constraints. A aplicação da migration foi validada em banco SQLite limpo.

## Decisões

- Node.js 24 com `node:sqlite` e servidor HTTP nativo.
- SQLite é a fundação local; RLS PostgreSQL não é aplicável neste banco.
- Isolamento local é aplicado pelo contexto de sessão, associação ativa, validação de membro e autorização backend.
- Os papéis iniciais são `admin`, `manager`, `operational` e `viewer`.
- Senhas usam `scrypt`; sessões usam tokens opacos persistidos e cookie `HttpOnly`.
- O fluxo de recuperação não envia e-mail nesta fase; a integração de e-mail permanece pendente.

## Testes executados

- `npm test`: 3/3 testes passaram.
- `npm run typecheck`: passou, validando sintaxe de 6 arquivos.
- `npm run lint`: passou em 3 arquivos de aplicação.
- `npm run build`: passou.
- `npm run migrate`: passou em diretório temporário limpo.
- Busca de mocks/fallbacks: não foram encontrados em `src/` ou `migrations/`; o termo `TODO` não foi usado na fundação.

## Critérios aprovados

- Projeto inicia com `npm start`.
- Banco local é criado e migrado por script versionado.
- Cadastro, login, sessão persistente e rejeição de credencial inválida foram exercitados.
- Organização criada é associada ao usuário criador.
- Organização ativa é persistida e troca para organização sem associação é bloqueada.
- Rota protegida retorna `401` sem sessão.
- Senhas não são armazenadas em texto puro.
- Auditoria é gravada para cadastro, login, logout, criação de organização, troca de organização e acesso negado.

## Critérios reprovados ou não comprovados

- RLS PostgreSQL: não aplicável ao SQLite local e não executado.
- E2E com navegador/socket TCP: bloqueado pelo ambiente, que retorna `EACCES` em loopback; os testes executados invocam o handler HTTP diretamente, preservando banco real e regras de autorização.
- Recuperação de senha por e-mail: endpoint e token hashado existem, mas provedor de e-mail não está configurado.
- Alteração/desativação de usuário por interface administrativa: modelo e endpoint de membro existem, mas a interface administrativa completa ainda não foi construída.
- Testes completos de dois usuários em dois tenants, alteração de `tenant_id`, edição/exclusão de recurso de negócio e sessão expirada: não há recursos de negócio nesta fase para exercitar esses casos.

## Bloqueios

1. Validar RLS em PostgreSQL/Supabase antes de produção.
2. Configurar provedor seguro de e-mail para recuperação de senha.
3. Executar E2E real em ambiente com sockets e navegador disponíveis.
4. Definir observabilidade/CI e política de segredos para homologação.

## Pendências

- Substituir ou complementar SQLite por PostgreSQL antes dos módulos de negócio, caso RLS seja requisito de produção.
- Expandir testes para os critérios de segurança restantes quando existirem recursos tenant-scoped.
- Completar telas separadas de Minha conta, Organização, Usuários e acesso e Segurança.
- Adicionar rate limiting, headers de segurança e gestão de convite de membros.

## Próxima fase recomendada

Não iniciar CRM ainda. Primeiro resolver os bloqueios de homologação acima ou formalmente aceitá-los para um ambiente de desenvolvimento controlado. Depois, a Fase 2 pode iniciar o CRM sobre esta fundação, com contratos, persistência e testes tenant-scoped.
