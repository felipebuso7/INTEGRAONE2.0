# Integral One V2 — Validação PostgreSQL/RLS

## Confirmado

- A migration PostgreSQL está em `migrations/postgres/001_foundation.sql`.
- Ela contém tabelas de identidade/organização, índices, funções auxiliares e políticas RLS.
- A migration SQLite local continua separada; nenhuma substituição de SQLite por PostgreSQL foi mascarada.
- Não foram executados `DROP` ou alterações remotas.

## Não confirmado/bloqueado

`BLOQUEIO EXTERNO — credencial PostgreSQL/Supabase ausente`.

Não há `DATABASE_URL`, `SUPABASE_URL`, chaves, `psql`, Docker ou Supabase CLI. Portanto não foi possível aplicar a migration, consultar políticas, criar dois tenants ou executar testes RLS reais.

## Procedimento autorizado quando o ambiente existir

```powershell
$env:DATABASE_URL = '<configurar fora do Git>'
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/001_foundation.sql
```

Antes de executar, confirmar projeto, ambiente e backup conforme o checklist de go-live. O placeholder acima não é uma credencial e não deve ser substituído em arquivo versionado.

## Evidência necessária

- projeto/ambiente confirmado sem expor segredo;
- versão/commit da migration;
- tabelas, foreign keys e índices conferidos;
- teste com Tenant A e B para leitura, alteração de ID, `organization_id`, edição e exclusão;
- resultados HTTP/SQL sem dados sensíveis.
