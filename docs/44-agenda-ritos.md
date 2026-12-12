# Agenda e ritos

## Escopo implementado

Foi implementado localmente o fluxo persistente de agenda para compromissos, reuniões, kick-offs, auditorias, visitas, treinamentos, ritos, follow-ups e tarefas agendadas.

Inclui eventos, participantes internos/externos, recorrências, ocorrências, vínculos com cliente/contrato/serviço/projeto/tarefa, alertas de conflito, reagendamento, conclusão, cancelamento e histórico.

## Arquivos

- `migrations/postgres/022_agenda_ritos.sql`
- `src/agenda.js`
- `src/agenda-ui.js`
- `src/security.js`
- `src/server.js`
- `tests/agenda.test.mjs`
- `supabase_pending_migrations.sql`

## Segurança

O `organization_id` é derivado do contexto autenticado do servidor. O payload não define tenant. A migration habilita RLS nas quatro tabelas da agenda, restringe leitura à organização ativa e restringe escrita a membros com perfil administrativo, gestor ou operacional. Participantes internos e todos os vínculos são validados na organização ativa.

## Validação local

- lint: aprovado;
- typecheck: aprovado;
- build: aprovado;
- testes automatizados: 52 aprovados, 1 teste real de login ignorado por credencial não configurada.

## Pendência remota

Em 17/11/2026, consulta REST somente leitura ao projeto configurado retornou HTTP 404 para `calendar_events`, `calendar_event_participants`, `calendar_event_occurrences` e `calendar_event_history`. Isso confirma que a migration 022 ainda não foi aplicada ou não está exposta no schema REST esperado.

Até a aplicação manual da migration no projeto Supabase correto, CRUD, persistência, RLS bilateral e E2E da Agenda permanecem bloqueados e não são declarados aprovados.

Pacote para aplicação manual: `supabase_pending_migrations.sql`.
