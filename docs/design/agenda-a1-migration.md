# A1 — Migração de agendas persistidas

Arquivo: `migrations/postgres/036_agenda_workspace.sql`.

## Compatibilidade

`022_agenda_ritos.sql` já fornece `calendar_events`, participantes, ocorrências, histórico e RLS. A A1 não cria uma segunda tabela de eventos. A migration 036 adiciona somente:

- `calendar_agendas`, com nome, cor, proprietário, visibilidade e `organization_id`;
- `calendar_events.all_day`;
- `calendar_events.color`;
- `calendar_events.agenda_id`;
- índice por organização, agenda e período;
- foreign key composta e policies RLS condicionais à existência.

Todas as operações são aditivas e reexecutáveis. Não há `DROP`, `TRUNCATE` ou exclusão de dados.

## Aplicação

O runner local confirmou que a migration 036 ainda está pendente remotamente, junto com a 032. A ação manual mínima é aplicar `032_safe_operational_services.sql` e depois `036_agenda_workspace.sql` no SQL Editor autenticado do projeto Supabase correto, confirmando tabelas, colunas, RLS e policies antes da homologação.
