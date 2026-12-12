# Runbook de migrations

**Data:** 2026-11-25

## Pré-condições

1. Confirmar `SUPABASE_URL` e `SUPABASE_PROJECT_REF` do mesmo projeto.
2. Configurar `DATABASE_URL` PostgreSQL administrativa em ambiente seguro.
3. Não usar `SUPABASE_ANON_KEY` para DDL ou prova de RLS.
4. Revisar o inventário e qualquer redefinição de função.

## Execução

```powershell
npm run env:check
npm run db:inventory
npm run db:status
npm run db:apply
npm run db:verify
```

O runner aplica 001–061 em ordem numérica, uma por transação, e grava nome, checksum, status, erro, início, conclusão e duração. Checksum divergente interrompe o processo. Falha fica registrada como `failed`; não existe marcação manual de sucesso. Nesta execução, 059–061 foram aplicadas manualmente no SQL Editor autenticado porque `DATABASE_URL` e CLI ainda não estão disponíveis.

## Reparo

```powershell
npm run db:repair
```

O reparo apenas lista ausências, falhas e divergências. Em checksum divergente, revisar o arquivo e o banco antes de qualquer alteração. Não usar DROP, DELETE, TRUNCATE ou recriação destrutiva.

## Pós-aplicação

`db:verify` precisa confirmar histórico completo, tabelas, constraints, foreign keys, índices, `relrowsecurity` e policies. Em seguida repetir testes autenticados por tenant/perfil, Storage e E2E.

