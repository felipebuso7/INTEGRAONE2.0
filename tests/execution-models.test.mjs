import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs';

const read = (file) => new Promise((resolve, reject) => readFile(new URL(file, import.meta.url), 'utf8', (error, data) => error ? reject(error) : resolve(data)));
const migration = await read('../migrations/postgres/019_service_execution_models.sql');
const routes = await read('../src/execution-models.js');
const security = await read('../src/security.js');

test('modelos de execução possuem catálogo, histórico, vínculo e RLS', () => {
  for (const table of ['service_execution_models', 'service_execution_model_history', 'service_execution_assignment_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const code of ['IMPLANTACAO_ISO', 'TREINAMENTO', 'ALOCACAO_PROFISSIONAL', 'OPERACAO_RECORRENTE', 'SERVICO_AVULSO']) assert.match(migration, new RegExp(code));
  for (const marker of ['execution_model_code', 'ensure_default_execution_models', 'services_execution_model_org_fk', 'contract_items_execution_model_snapshot', 'active_org_id()', 'enable row level security']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend protege modelos, ativa serviço por modelo e deriva organização', () => {
  for (const marker of ['/api/execution-models', 'catalog.execution_models.read', 'catalog.execution_models.manage', '/api/catalog/services/:id/execution-model', 'organization.id', 'service_execution_model_history']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
  assert.match(security, /catalog\.execution_models\.manage/);
});
