import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs';

const read = (file) => new Promise((resolve, reject) => readFile(new URL(file, import.meta.url), 'utf8', (error, data) => error ? reject(error) : resolve(data)));
const migration = await read('../migrations/postgres/020_trainings.sql');
const routes = await read('../src/trainings.js');
const journeyMigration = await read('../migrations/postgres/044_training_journey.sql');
const ui = await read('../src/trainings-ui.js');
const managementMigration = await read('../migrations/postgres/048_training_management_fields.sql');
const structuredUi = await read('../src/training-structured-ui.js');

test('treinamentos possuem turmas, presença, materiais, evidências, certificados e RLS', () => {
  for (const table of ['trainings', 'training_classes', 'training_participants', 'training_materials', 'training_evidences', 'training_certificates']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  assert.match(migration, /training_classes_id_org_unique unique \(id, organization_id\)/);
  assert.match(migration, /training_participants_id_org_unique unique \(id, organization_id\)/);
  assert.match(migration, /customer_contacts_id_org_unique unique \(id, organization_id\)/);
  for (const marker of ['contract_id', 'service_id', 'project_id', 'execution_model_code', 'training_classes_training_org_fk', 'training_participants_class_org_fk', 'enable row level security']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend valida contrato, serviço TREINAMENTO, cliente, projeto e permissões', () => {
  for (const marker of ['/api/trainings', 'training.read', 'training.manage', 'execution_model_code', 'serviceForContract', 'organization.id', 'attendanceStatus', 'certificate']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
});

test('jornada de treinamento possui etapas persistidas, Storage, revisão, encerramento e medição condicionada', () => {
  for (const table of ['training_journeys', 'training_history']) assert.match(journeyMigration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['kickoff', 'planning', 'execution', 'evaluation', 'closed_at', 'training_journeys_training_org_fk', 'training_evidences_status_check', 'enable row level security']) assert.match(journeyMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/api/trainings/:id/journey', '/api/trainings/:id/kickoff', '/api/trainings/evidences/:id/review', '/api/trainings/:id/close', 'eligibleForMeasurement', 'storageUpload', 'responsibleConfirmed', 'attendance_list', 'instructor_report']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['Jornadas de treinamento', 'Kickoff', 'Planejamento', 'Execução', 'Avaliação', 'Evidências', 'Encerrar treinamento']) assert.match(ui, new RegExp(marker));
  assert.doesNotMatch(journeyMigration, /drop table|truncate table|delete from/i);
});

test('gestão do treinamento possui responsável, campos operacionais estruturados e kickoff persistido na Agenda', () => {
  assert.match(managementMigration, /responsible_user_id/);
  for (const marker of ['necessidade', 'objetivo', 'público-alvo', 'participantes', 'local', 'carga horária', 'evidências', 'avaliação', 'Agendar kickoff']) assert.match(structuredUi + ui, new RegExp(marker, 'i'));
  for (const marker of ['customer_id', 'contract_id', 'service_id', 'measurements', 'history', 'storageUpload', 'calendar_events', 'responsibleConfirmed']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(managementMigration, /drop table|truncate table|delete from/i);
});

test('treinamento impede conclusão bypass, mantém contexto das evidências e medição idempotente', () => {
  assert.match(routes, /Use o encerramento do treinamento após validar os documentos obrigatórios/);
  assert.match(routes, /A turma não pertence a este treinamento/);
  assert.match(routes, /O participante não pertence à organização/);
  assert.match(routes, /alreadyLinked/);
  assert.match(routes, /material_created/);
});
