import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs';

const migrationText = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/016_iso_implementations.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const routesText = await new Promise((resolve, reject) => readFile(new URL('../src/implementations.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const uiText = await new Promise((resolve, reject) => readFile(new URL('../src/implementations-ui.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const atomicMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/052_atomic_implementation_contract_link.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const executionMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/056_implementation_execution_progress.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const operationUi = await new Promise((resolve, reject) => readFile(new URL('../src/implementation-operation-ui.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const supportMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/063_implementation_questions_nc_action_plans.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const ritualMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/073_iso_ritual_minutes_audit.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const ritualUi = await new Promise((resolve, reject) => readFile(new URL('../src/implementation-ritual-ui.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const traceabilityMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/062_implementation_task_traceability.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const progressUi = await new Promise((resolve, reject) => readFile(new URL('../src/implementation-progress-ui.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const agendaUi = await new Promise((resolve, reject) => readFile(new URL('../src/implementation-agenda-ui.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const agendaRoutes = await new Promise((resolve, reject) => readFile(new URL('../src/agenda.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const deleteConsistencyMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/064_implementation_progress_delete_consistency.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const evidenceLifecycleMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/093_iso_evidence_lifecycle.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const progressMetricsMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/094_iso_persisted_progress_metrics.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const preAuditMigration = await new Promise((resolve, reject) => readFile(new URL('../migrations/postgres/095_iso_pre_audit_kit.sql', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const sanitizedPage = await import('../src/implementations-page-sanitized.js');

test('implantação ISO copia hierarquia, mantém tenant e calcula tarefas persistidas', () => {
  for (const table of ['implementations', 'implementation_phases', 'implementation_clauses', 'implementation_requirements', 'implementation_items', 'implementation_tasks', 'implementation_documents']) assert.match(migrationText, new RegExp(`create table if not exists public\\.${table}`));
  assert.match(migrationText, /create_implementation_from_standard/);
  assert.match(migrationText, /source_standard_version/);
  assert.match(migrationText, /implementation_tasks_done_check/);
  assert.match(migrationText, /active_org_id\(\)/);
  assert.doesNotMatch(migrationText, /drop table|truncate table|delete from/i);
});

test('backend protege cliente, projeto, norma, responsável e status', () => {
  for (const marker of ['implementations.read', 'implementations.manage', 'create_implementation_from_standard', 'organization_id', 'customer_id', 'project_id', 'implementation_tasks']) assert.match(routesText, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(routesText, /body\.tenant_id|body\.organization_id/);
});

test('implantação possui filtro de status sem combinação contraditória', () => {
  assert.match(routesText, /requestedStatus \? `status=eq/);
});

test('interface possui criação, status, progresso, tarefas e documentos esperados', () => {
  for (const marker of ['Implantação ISO', 'Nova implantação', 'implementationStatus', 'Progresso', 'Tarefas', 'Documentos esperados']) assert.match(uiText, new RegExp(marker));
});

test('HTML da implantação não injeta script no meio do JavaScript', () => {
  assert.doesNotMatch(sanitizedPage.implementationsPage, /const\s*<script/i);
  assert.doesNotMatch(sanitizedPage.implementationsPage, /<script\s+id=["']integral-implementation-team-ui["']/i);
});

test('central de acompanhamento orienta a próxima ação e organiza a jornada', () => {
  for (const marker of ['Central de acompanhamento', 'Próxima ação', 'Continuar implantação', 'implementation-journey', 'Minhas tarefas', 'Aguardando cliente', 'Requer correção', 'Atrasadas', 'implementation-task-row']) assert.match(operationUi, new RegExp(marker));
  assert.match(routesText, /context, phases, items: mappedItems/);
  assert.match(routesText, /customers\?id=eq/);
});

test('aplicação contratual da norma é atômica e não depende de PATCH posterior', () => {
  assert.match(atomicMigration, /create_implementation_from_standard_with_contract/);
  assert.match(atomicMigration, /contract_items/);
  assert.match(routesText, /create_implementation_from_standard_with_contract/);
  assert.doesNotMatch(routesText, /if \(body\.contractId \|\| body\.contractItemId\).*PATCH/s);
});

test('execução persiste respostas, evidências, estados e progresso por fase', () => {
  for (const marker of ['progress', 'phase_progress', 'execution_status', 'recalculate_implementation_progress', 'implementation_items_progress_after_change', 'implementation_evidence_progress_after_change', 'needs_correction', 'awaiting_customer']) assert.match(executionMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/operational', '/response', '/evidence', 'review_comment', 'storageUpload', 'A resposta obrigatória não pode ficar vazia']) assert.match(routesText + operationUi, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(executionMigration, /drop table|truncate table|delete from/i);
});

test('ciclo de evidências exige justificativa, preserva versões e restringe o portal ao cliente', () => {
  for (const marker of ['response/review', 'A justificativa da correção é obrigatória', 'reviewed_by', 'rejection_reason', 'version', 'storageSignedUrl']) assert.match(routesText, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['implementation_responses_portal_customer_insert', 'implementation_responses_portal_customer_update', 'implementation_evidence_portal_customer_insert', 'integralone_iso_evidence_storage_read', 'status in']) assert.match(evidenceLifecycleMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(evidenceLifecycleMigration, /drop\s+table|truncate\s+table|delete\s+from/i);
});

test('tarefas da implantação possuem rastreabilidade, decisões e planos de ação persistidos', () => {
  for (const marker of ['customer_id', 'phase_id', 'sort_order', 'priority', 'depends_on_task_id', 'expected_document', 'completed_by', 'blocked_reason', 'implementation_approvals', 'implementation_nonconformities', 'implementation_action_plans']) {
    assert.match(traceabilityMigration, new RegExp(marker));
  }
  assert.match(traceabilityMigration, /implementation_tasks_phase_org_fk/);
  assert.match(traceabilityMigration, /implementation_tasks_customer_org_fk/);
  assert.match(traceabilityMigration, /implementation_tasks_traceability_after_insert/);
  assert.match(routesText, /completed_by/);
  assert.match(routesText, /blocked_reason/);
  assert.doesNotMatch(traceabilityMigration, /drop table|truncate table|delete from/i);
});

test('perguntas, evidências, não conformidades e planos de ação têm persistência e fluxo de revisão', () => {
  for (const marker of ['implementation_questions', 'question_id', 'implementation_nonconformities', 'corrective_action', 'implementation_action_plans', 'expected_evidence', 'approval_status']) assert.match(supportMigration, new RegExp(marker));
  for (const marker of ['/questions', '/nonconformities', '/action-plans', 'implementation_approvals']) assert.match(routesText, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['Perguntas e não conformidades', 'Adicionar pergunta', 'Criar não conformidade', 'Abrir plano de ação', 'Salvar resposta']) assert.match(operationUi, new RegExp(marker));
  assert.doesNotMatch(supportMigration, /drop table|truncate table|delete from/i);
});

test('ritos ISO possuem atas versionadas, aprovação, anexos, histórico e vínculo com a Agenda', () => {
  for (const marker of ['implementation_events', 'implementation_event_participants', 'implementation_event_minutes', 'implementation_event_attachments', 'implementation_event_history', 'agenda_event_id', 'minutes_status', 'enable row level security', 'integralone_iso_event_attachment_read']) assert.match(ritualMigration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const marker of ['/events', '/minutes', '/minutes/decision', '/history', '/attachments', 'calendar_events', 'implementation_approvals']) assert.match(routesText, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const marker of ['Ritos e atas ISO', 'Criar rito e evento na Agenda', 'Salvar rascunho', 'Enviar para aprovação']) assert.match(ritualUi, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(ritualMigration, /drop\s+table|truncate\s+table|delete\s+from/i);
});

test('implantação integra tarefas com Agenda e dashboard sem esconder bloqueios', async () => {
  assert.match(routesText, /Informe o motivo do bloqueio antes de bloquear a tarefa/);
  assert.match(agendaRoutes, /from-task/);
  const serverText = await new Promise((resolve, reject) => readFile(new URL('../src/server.js', import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
  for (const marker of ['implementationProgressDashboardScript', 'implementationAgendaTaskScript']) assert.match(serverText, new RegExp(marker));
  for (const marker of ['Tarefas atrasadas', 'Não conformidades abertas']) assert.match(progressUi, new RegExp(marker));
  assert.match(agendaUi, /Adicionar à agenda/);
});

test('progresso exclui arquivados no endpoint e recalcula após exclusões', () => {
  assert.match(routesText, /implementation_items\?organization_id=.*execution_status=neq\.archived/);
  assert.match(routesText, /implementation_tasks\?organization_id=.*status=not\.in\.\(cancelled,archived\)/);
  assert.match(routesText, /implementation_documents\?organization_id=.*status=not\.in\.\(cancelled,archived\)/);
  for (const table of ['implementation_items', 'implementation_tasks', 'implementation_documents', 'implementation_responses', 'implementation_evidence']) {
    assert.match(deleteConsistencyMigration, new RegExp(`${table}_progress_after_delete`));
  }
  assert.match(deleteConsistencyMigration, /sem itens o progresso permanece 0/i);
  assert.match(deleteConsistencyMigration, /itens opcionais ativos seguem a mesma regra/i);
});

test('listagem de implantações recompõe progresso e progresso por fase dos itens persistidos', () => {
  assert.match(routesText, /select=id,implementation_id,execution_status/);
  assert.doesNotMatch(routesText, /implementation_items[^`]*select=id,implementation_id,phase_id,execution_status/);
  assert.match(routesText, /phaseProgress/);
  assert.match(routesText, /completed_item_count/);
  assert.match(routesText, /ownItems\.length \? Math\.round/);
});

test('progresso ISO persistido cobre pesos, fases, cláusulas, requisitos e contadores operacionais', () => {
  for (const marker of ['progress_metrics', 'default_weight', 'total_weight', 'completed_weight', 'awaiting_customer', 'awaiting_consultant', 'needs_correction', 'overdue', 'jsonb_object_agg', 'implementation_clauses', 'implementation_requirements']) assert.match(progressMetricsMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.match(routesText, /progress_metrics/);
  assert.doesNotMatch(progressMetricsMigration, /drop\s+table|truncate\s+table|delete\s+from/i);
});

test('kit pré-auditoria consolida trilha e bloqueia prontidão com requisito obrigatório pendente', () => {
  for (const marker of ['pre_audit_ready', 'mark_implementation_pre_audit_ready', 'is_required', 'v_pending > 0', 'implementation_items', 'implementation_documents']) assert.match(preAuditMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/pre-audit-kit', 'readyForAudit', 'mandatoryPending', 'approvedDocuments', 'pendingDocuments', 'nextSteps', 'risks', 'minutes']) assert.match(routesText, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(preAuditMigration, /drop\s+table|truncate\s+table|delete\s+from/i);
});
