import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const migration = await read('../migrations/postgres/028_non_iso_service_operations.sql');
const operationalMigration = await read('../migrations/postgres/029_non_iso_operational_services.sql');
const routes = await read('../src/service-operations.js');
const security = await read('../src/security.js');

test('modelos não ISO possuem persistência, vínculos compostos, histórico e RLS', () => {
  for (const table of ['service_operations', 'recurring_operation_routines', 'recurring_operation_indicators', 'recurring_operation_runs', 'service_operation_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['OPERACAO_RECORRENTE', 'SERVICO_AVULSO', 'customer_id', 'contract_id', 'service_id', 'project_id', 'service_operation_history', 'active_org_id()', 'enable row level security']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend deriva organização, valida cadeia LPU e expõe operações recorrentes e avulsas', () => {
  for (const marker of ['/api/service-operations', 'service_operations.read', 'service_operations.manage', 'recurring_operation_routines', 'recurring_operation_indicators', 'recurring_operation_runs', 'modelCode', 'organization.id']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
  assert.match(security, /service_operations\.manage/);
});

test('serviços operacionais possuem ASO, documentação, plataformas, tarefas, documentos e RLS', () => {
  for (const table of ['operational_service_tasks', 'operational_service_documents', 'operational_aso_records', 'operational_platform_records']) assert.match(operationalMigration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['ASO', 'DOCUMENTACAO', 'PLATAFORMA_TERCEIROS', 'OUTRO_SERVICO_OPERACIONAL', 'service_operations', 'operation_id', 'operational_tasks_operation_org_fk', 'operational_documents_document_org_fk', 'active_org_id()', 'enable row level security']) assert.match(operationalMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(operationalMigration, /drop table|truncate table|delete from/i);
});

test('backend expõe CRUD operacional sem confiar no tenant do payload', () => {
  for (const marker of ['/api/service-operations/:id/tasks', '/api/service-operations/tasks/:id', '/api/service-operations/:id/documents', '/api/service-operations/:id/aso', '/api/service-operations/:id/platform', 'operational_service_tasks', 'operational_service_documents', 'operational_aso_records', 'operational_platform_records']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
});
