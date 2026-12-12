# Integral One V2 — Migrations PostgreSQL locais

## Migrations preparadas

- `migrations/postgres/001_foundation.sql`;
- `migrations/postgres/002_crm.sql`.

Ambas são separadas do migrador SQLite e não foram aplicadas, pois não há PostgreSQL acessível.

O Docker Desktop não foi instalado: o instalador oficial exigiu permissão administrativa. Portanto, nenhum container, banco ou migration foi iniciado nesta máquina.

## Procedimento reproduzível

```powershell
Copy-Item .env.example .env.local
# preencher POSTGRES_PASSWORD somente em .env.local
npm run db:local:up
npm run db:local:health
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/001_foundation.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/002_crm.sql
```

Antes de declarar sucesso, consultar `information_schema`, constraints, índices e `pg_policies`. Não executar `DROP` nem seed demonstrativo.
