# Agenda e ritos — especificação refinada

## Estado

Preparação local בלבד. O módulo não deve ser ativado antes da validação remota do RLS e da existência de clientes, serviços, contratos, projetos e tarefas no Supabase.

## Modelo proposto

### `calendar_events`

- `id`;
- `organization_id`;
- `title`;
- `event_type`: compromisso, reunião, kick-off, auditoria, visita, treinamento, rito, follow-up ou tarefa;
- `starts_at`, `ends_at`, `timezone`;
- `location`, `meeting_url`;
- `priority`, `status`, `reminder_minutes`;
- `recurrence_rule`, `recurrence_until`, `recurrence_parent_id`;
- `client_id`, `contract_id`, `service_id`, `project_id`, `task_id`;
- `notes`, `result`, `evidence_url`;
- `created_by`, `updated_by`, timestamps, `archived_at`.

### `calendar_event_participants`

- `organization_id`;
- `event_id`;
- `user_id` ou participante externo controlado;
- `response_status`;
- timestamps;
- FK composta evento/tenant e membro/tenant quando for usuário interno.

### `calendar_event_occurrences`

- `organization_id`;
- `event_id`;
- `occurrence_starts_at`, `occurrence_ends_at`;
- `status`;
- `result`, `evidence_url`;
- auditoria de reagendamento e conclusão.

## Invariantes obrigatórias

1. `organization_id` vem exclusivamente da sessão autenticada.
2. Todos os vínculos (`client_id`, `contract_id`, `service_id`, `project_id`, `task_id`) devem pertencer ao mesmo tenant.
3. `ends_at` deve ser posterior a `starts_at`.
4. Participantes internos devem ser membros ativos do tenant.
5. Eventos arquivados não aparecem nas agendas ativas.
6. Recorrência gera ocorrências persistidas; não é calculada somente no frontend.
7. Reagendamento e cancelamento preservam histórico.
8. Conflito de horário gera alerta, mas não bloqueia automaticamente sem regra de negócio explícita.
9. Cliente externo somente acessa eventos explicitamente autorizados e nunca consulta a tabela diretamente.
10. Toda alteração relevante registra ator, data, valores anterior e posterior.

## RLS e autorização

- leitura: membro ativo, tenant ativo e permissão de agenda;
- criação: usuário autenticado, membro ativo e permissão de criação;
- edição/cancelamento: responsável, gestor ou administrador conforme permissão;
- participante: somente usuário do mesmo tenant;
- cliente externo: endpoint específico, com escopo explícito;
- nenhuma policy deve confiar em `organization_id` enviado pelo cliente.

## Testes de aceite

- criação vinculada a cliente, contrato, serviço, projeto e tarefa;
- rejeição de qualquer vínculo cruzado;
- participantes internos e externos autorizados;
- recorrência com ocorrências persistidas;
- edição, reagendamento, conclusão e cancelamento auditados;
- conflito de horário alertado;
- persistência após recarregar e novo login;
- acesso A→A permitido e A→B bloqueado;
- endpoint administrativo sem permissão retorna `403` ou `404` conforme política;
- execução somente após RLS remoto validado.

## Contratos de API

- `GET /api/agenda/events`: lista paginada, com período, responsável, equipe, cliente, projeto e status.
- `POST /api/agenda/events`: cria evento e, opcionalmente, participantes e regra de recorrência em operação transacional.
- `GET /api/agenda/events/:id`: retorna somente evento visível no tenant ativo.
- `PATCH /api/agenda/events/:id`: edita dados e registra histórico.
- `POST /api/agenda/events/:id/reschedule`: cria alteração de ocorrência sem sobrescrever histórico.
- `POST /api/agenda/events/:id/complete`: conclui ocorrência e exige resultado quando aplicável.
- `POST /api/agenda/events/:id/cancel`: cancela o evento/ocorrência com motivo.
- `GET /api/agenda/events/:id/history`: consulta auditoria autorizada.

Nenhum endpoint deve aceitar `organization_id`, proprietário ou permissão vindos livremente do frontend.

## Fluxo de interface

1. Selecionar período e visão dia/semana/mês/lista.
2. Usar “Novo evento” com formulário dividido em contexto, agenda, participantes e resultado.
3. Validar início/fim, vínculos do mesmo tenant e responsáveis ativos antes do envio.
4. Exibir alerta de conflito sem declarar sucesso antes da resposta persistida.
5. Desabilitar o envio durante a operação.
6. Mostrar estado vazio, carregamento, erro operacional e confirmação de conclusão/cancelamento.
7. Após salvar, atualizar lista e detalhe; recarregamento deve recuperar o registro do backend.
