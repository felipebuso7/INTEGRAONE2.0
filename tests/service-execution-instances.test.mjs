import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const migration = await read('../migrations/postgres/047_service_execution_instances.sql');
const routes = await read('../src/service-execution-instances.js');
const models = await read('../src/execution-models.js');
const server = await read('../src/server.js');

test('jornadas operacionais são versionadas, persistidas por contrato e derivadas do modelo', () => {
  for (const table of ['service_execution_instances', 'service_execution_instance_items', 'service_execution_instance_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['definition jsonb', 'model_version', 'model_snapshot', 'contract_item_service_execution_instance', 'on conflict (organization_id, contract_item_id) do nothing', 'active_org_id()', 'enable row level security', 'TREINAMENTO', 'ALOCACAO_PROFISSIONAL']) assert.ok(migration.toLowerCase().includes(marker.toLowerCase()), `marker ausente: ${marker}`);
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('API lista, detalha e atualiza jornadas e itens sem aceitar tenant do payload', () => {
  for (const marker of ['/api/service-executions', '/api/service-executions/:id/items/:itemId', 'service_operations.read', 'service_operations.manage', 'service_execution_instance_history']) assert.ok((routes + server).includes(marker), `marker ausente: ${marker}`);
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
});

test('modelo operacional aceita definição configurável e versiona alterações', () => {
  assert.match(models, /body\.definition/);
  assert.match(models, /version: Number\(existing\.version \|\| 1\) \+ 1/);
});
