# Status de migrations

**Data:** 2026-11-25  
**Fonte:** `npm run db:inventory`, `npm run db:status`, `npm run db:verify`, `npm test` e aplicação autenticada das migrations 059–061 no projeto Supabase confirmado.

## Resultado

- Migrations locais encontradas: **63**, versões 001–063.
- Versões duplicadas: **0**.
- Operações destrutivas detectadas pelo inventário: **0**.
- Redefinições de funções detectadas: **8 grupos versionados**; são compatibilidades/evoluções que devem permanecer sob revisão de checksum e ordem.
- Migrations aplicadas e confirmadas remotamente nesta execução: **059, 060 e 061**, via SQL Editor autenticado, com registro no histórico remoto.
- Histórico remoto `integralone_migration_history`: confirmado durante a aplicação autenticada; não é validável pelo REST anônimo.
- Estruturas acessíveis via REST: somente evidência limitada; classificadas como `SCHEMA_ACESSIVEL_NAO_CONFIRMADA`.
- A cadeia 001–058 ainda não foi reconfirmada integralmente nesta execução; as migrations 059–061 dependem de estruturas anteriores existentes e foram aplicadas sem destruição.
- RLS, policies, constraints e Storage: **não confirmados**; `db:verify` bloqueia sem PostgreSQL administrativo.

## Regressão local

- 110/110 testes aprovados após incluir as migrations 062–063 de rastreabilidade, perguntas, evidências, não conformidades e planos de ação.
- As migrations 062–063 estão criadas e validadas localmente, mas ainda não foram confirmadas no histórico PostgreSQL remoto.
- O E2E de arquivamento ainda apresenta bloqueio de navegação/estado na etapa de restauração; não foi mascarado.
- Lint, typecheck e build: aprovados.

## Regra de interpretação

Uma tabela acessível por REST não equivale a migration aplicada. O único estado “aplicada” aceito é o histórico PostgreSQL com checksum e `status=applied`, seguido de verificação de schema/RLS.

