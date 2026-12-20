import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/022_agenda_ritos.sql', import.meta.url), 'utf8');
const routes = await readFile(new URL('../src/agenda.js', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/agenda-ui.js', import.meta.url), 'utf8');
const finalUi = await readFile(new URL('../src/agenda-ui-final.js', import.meta.url), 'utf8');
const rebuildUi = await readFile(new URL('../src/agenda-interface-rebuild.js', import.meta.url), 'utf8');
const contextMigration = await readFile(new URL('../migrations/postgres/057_agenda_context_links.sql', import.meta.url), 'utf8');
const scopeMigration = await readFile(new URL('../migrations/postgres/058_agenda_profile_scopes_rites.sql', import.meta.url), 'utf8');
const periodicityMigration = await readFile(new URL('../migrations/postgres/071_iso_rites_calendar_periodicity.sql', import.meta.url), 'utf8');
const riteContextMigration = await readFile(new URL('../migrations/postgres/086_agenda_rite_context.sql', import.meta.url), 'utf8');
const recurrenceOptionsMigration = await readFile(new URL('../migrations/postgres/087_agenda_recurrence_options.sql', import.meta.url), 'utf8');
const scopeIntegrityMigration = await readFile(new URL('../migrations/postgres/088_agenda_scope_integrity.sql', import.meta.url), 'utf8');
const remindersMigration = await readFile(new URL('../migrations/postgres/089_agenda_reminders.sql', import.meta.url), 'utf8');
const agendaFoundation = await readFile(new URL('../src/agenda-unslop-foundation.js', import.meta.url), 'utf8');

test('agenda possui eventos, participantes, ocorrências, histórico, vínculos e RLS', () => {
  for (const table of ['calendar_events', 'calendar_event_participants', 'calendar_event_occurrences', 'calendar_event_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['client_id', 'contract_id', 'service_id', 'project_id', 'task_id', 'recurrence_rule', 'calendar_events_dates_check', 'calendar_event_occurrence_unique', 'enable row level security']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend da agenda deriva tenant, valida vínculos, conflitos e histórico', () => {
  for (const marker of ['/api/agenda/events', 'agenda.read', 'agenda.manage', 'active_org', 'conflicts', 'calendar_event_history', 'recurrence_rule']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
  assert.match(routes, /starts_at=lt/);
  assert.match(routes, /ends_at=gt/);
  assert.match(routes, /taskId.*projectId/);
  assert.match(routes, /Status de evento inválido/);
});

test('interface oferece visões, criação, filtros e estados de agenda', () => {
  for (const marker of ['agendaView', 'agendaDate', 'agendaCreate', 'agendaSearch', 'agendaStatus', 'agendaRefresh', 'Concluir', 'Cancelar']) assert.match(ui, new RegExp(marker));
});

test('interface final usa grade real e formulário com vínculos operacionais', () => {
  for (const marker of ['agenda-time-shell', 'agenda-time-body', 'agenda-now-line', 'data-agenda-view="week"', 'agendaMiniCalendar', 'data-agenda-open']) assert.match(finalUi, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['Criar rito', 'agendaStandard', 'agendaParticipants', 'agendaDocuments', 'agendaContract', 'agendaService', 'agendaImplementation', 'agendaTraining', 'agendaAllocation', 'agendaMobileSidebarButton', 'agenda-status{display:none}']) assert.match(rebuildUi, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
});

test('agenda mantém contexto operacional completo e valida isolamento dos vínculos', () => {
  for (const marker of ['description', 'lead_id', 'implementation_id', 'training_id', 'allocation_id', 'workplace_name', 'department_name', 'validate_calendar_event_context_links', 'calendar_events_context_links_guard']) assert.match(contextMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['leadId', 'implementationId', 'trainingId', 'allocationId', 'workplaceName', 'departmentName', 'origin']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(contextMigration, /drop table|truncate table|delete from/i);
});

test('ritos persistem norma e documentos relacionados com RLS', () => {
  for (const marker of ['standard_id', 'calendar_event_documents', 'document_id', 'active_org_id()', 'has_org_role']) assert.match(riteContextMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(riteContextMigration, /drop table|truncate table|delete from/i);
});

test('recorrência suporta intervalos e limites sem apagar dados', () => {
  for (const marker of ['daily', 'weekly', 'biweekly', 'recurrence_config', 'count', 'weekdays']) assert.match(recurrenceOptionsMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['biweekly', 'recurrenceWeekdays', 'recurrenceCount', '366']) assert.match(routes + rebuildUi + agendaFoundation, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(recurrenceOptionsMigration, /drop table|truncate table|delete from/i);
});

test('agenda aplica escopo por perfil e persiste ritos ISO', () => {
  for (const marker of ['visibility_scope', 'rite_type', 'rite_status', 'completed_at', 'implementation_task_id', 'calendar_event_visible_to_user', 'calendar_events_read_scoped', 'calendar_event_history_read_scoped']) assert.match(scopeMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/api/agenda/rites', '/api/agenda/from-task', 'visibleToCurrent', 'visibilityScope', 'riteType', 'rite_status', 'rite_completed']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(scopeMigration, /drop table|truncate table|delete from/i);
});

test('agenda não cria eventos duplicados ao adicionar a mesma tarefa', () => {
  assert.equal((routes.match(/'POST \/api\/agenda\/from-task':/g) || []).length, 1);
  assert.match(routes, /alreadyExists: true/);
});

test('ritos ISO persistem fase, periodicidade, recorrência e ocorrências futuras', () => {
  for (const marker of ['phase_id', 'periodicity', 'recurrence_config', 'calendar_events_phase_org_fk', 'calendar_events_periodicity_check']) assert.match(periodicityMigration, new RegExp(marker));
  for (const marker of ['quarterly', 'semiannual', 'annual', 'validatePhase', 'resolveRecurrence', 'calendar_event_occurrences?on_conflict']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const marker of ['Periodicidade do rito', 'Trimestral', 'Semestral', 'Anual', 'agendaPhase']) assert.match(rebuildUi, new RegExp(marker));
  assert.doesNotMatch(periodicityMigration, /drop table|truncate table|delete from/i);
});

test('detalhe do rito expõe execução, tarefas e anexos com escopo do tenant', () => {
  for (const marker of ['Detalhe do rito', 'Confirmar participação', 'Iniciar rito', 'Concluir rito', 'Reagendar', 'Cancelar', 'Criar tarefa', 'Anexar documento', 'Próximos passos', 'Histórico']) assert.match(agendaFoundation, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/api/agenda/events/:id/documents', 'agenda.manage', 'organization_id', 'calendar_event_documents']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
});

test('agenda mantém integridade das tarefas ISO e escopo dos documentos relacionados', () => {
  for (const marker of ['calendar_events_implementation_task_org_fk', 'not valid', 'calendar_events_org_implementation_task_idx', 'calendar_event_visible_to_user', 'project_manager']) assert.match(scopeIntegrityMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['implementationTaskId', 'implementation_tasks', 'A tarefa da implantação precisa pertencer']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(scopeIntegrityMigration, /drop table|truncate table|delete from/i);
});

test('lembretes são modelados sem envio implícito e sem duplicidade', () => {
  for (const marker of ['calendar_event_reminder_configs', 'calendar_event_reminder_deliveries', 'before_5_days', 'before_2_days', 'day_of', 'overdue', 'cancelled', 'rescheduled', 'attempt_count', 'last_error', 'calendar_event_reminder_configs_unique', 'calendar_event_reminder_deliveries_unique', 'enable row level security']) assert.match(remindersMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/api/agenda/events/:id/reminders', 'providerConfigured', 'sent: false', 'reminderDate', 'reminderMessage', 'Reenviar', 'Lembretes']) assert.match(routes + agendaFoundation, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(remindersMigration, /drop table|truncate table|delete from/i);
});
