# Integral One V2 — Fase 2: migrations CRM

## Migration PostgreSQL

`migrations/postgres/002_crm.sql` cria `leads`, `lead_activities` e `lead_transfers` com `organization_id`, foreign keys, índices, timestamps, criador/atualizador, status, arquivamento e constraints de domínio.

## Segurança

A migration habilita RLS e cria políticas de leitura, inserção, atualização e exclusão. A leitura de leads limita o operacional aos leads atribuídos; administradores, gestores e visualizadores podem consultar o escopo permitido. Transferência exige papel administrativo/gestor. Atividades exigem relação com lead e mesma organização.

## Execução

Não aplicada: `DATABASE_URL`, Supabase e `psql` estão ausentes. Não há banco PostgreSQL local nem Docker disponível. A migration não foi executada em SQLite, pois isso alteraria a semântica RLS/tipos do alvo.

## Comando reproduzível quando houver ambiente

```powershell
$env:DATABASE_URL = '<configurar fora do Git>'
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/001_foundation.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations/postgres/002_crm.sql
```

Antes da execução, confirmar ambiente, backup e ausência de migration destrutiva.
