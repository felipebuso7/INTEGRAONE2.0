# Pipeline canônico de migrations PostgreSQL

**Atualizado:** 2026-11-20

## Fluxo

```powershell
npm run db:inventory
npm run db:status
npm run db:verify
npm run db:apply
npm run db:repair
```

`db:inventory` descobre todos os arquivos numerados em `migrations/postgres/`, ordena por versão, calcula SHA-256, identifica versões duplicadas, funções redefinidas e operações destrutivas.

`db:status` consulta o histórico confiável quando ele existe. Via REST, tabelas acessíveis são classificadas apenas como `SCHEMA_ACESSIVEL_NAO_CONFIRMADA`; isso não prova que uma migration foi aplicada e não prova RLS, policies, constraints ou Storage.

`db:apply` exige `DATABASE_URL`, cria/usa `public.integralone_migration_history` e aplica somente versões sem status `applied`, em ordem, uma por transação. Registra `running`, `applied` ou `failed`, checksum, timestamps, duração em milissegundos e mensagem de erro. Checksum divergente bloqueia a execução.

`db:verify` exige PostgreSQL administrativo e consulta histórico, tabelas públicas, constraints, RLS e quantidade de policies. Sem conexão direta, falha explicitamente; não usa REST anônimo como substituto.

`db:repair` não marca migration artificialmente. Ele lista versões ausentes, falhas e divergências e orienta executar `db:apply` após revisão.

## Ordem e segurança

A ordem canônica é a ordenação numérica de 001 a 058. O runner não pula versões nem executa migrations fora da pasta PostgreSQL. Nenhuma migration pode conter `DROP TABLE`, `DROP SCHEMA`, `TRUNCATE` ou `DELETE FROM`; alterações de constraints/policies devem possuir substituição explícita e revisão.

## Estado desta execução

- `SUPABASE_URL`, `SUPABASE_PROJECT_REF` e chave anônima estão configuradas.
- REST responde HTTP 200 para a consulta pública de organizações, mas isso não comprova aplicação nem autorização.
- `DATABASE_URL`, `psql`, `pg_isready` e Supabase CLI não estão disponíveis.
- Docker está instalado, porém o daemon não está em execução.
- `db:status` encontrou várias estruturas remotas ausentes/não confirmadas, incluindo 029, 032, 036, 038, 040, 042–054, 056–058.
- Storage permanece não verificável via REST anônimo.
- Há documentos históricos que mencionam SQLite (`docs/07`, `docs/09`, `docs/10`, `docs/20`, `docs/21`); eles não descrevem o runtime atual. A fonte operacional atual é `README.md`, `package.json`, `scripts/db-*` e o código Supabase REST. A suíte também mantém o teste de que o runtime não contém adaptador SQLite.

## Ação externa mínima

Configurar, em sessão segura e no projeto Supabase correto, uma `DATABASE_URL` PostgreSQL administrativa. Então executar `npm run db:inventory`, `npm run db:status`, `npm run db:apply` e `npm run db:verify`. Só depois de `db:verify` sem problemas o histórico pode ser usado como confirmação de homologação.
