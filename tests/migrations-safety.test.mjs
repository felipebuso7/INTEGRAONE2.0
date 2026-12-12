import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const files = {
  '007': 'migrations/postgres/007_service_catalog.sql',
  '008': 'migrations/postgres/008_tenant_active_org_guards.sql',
  '015': 'migrations/postgres/015_crm_commercial_customer_policy.sql'
};

test('migrations 007, 008 e 015 são não destrutivas e ordenadas', async () => {
  const sql = await Promise.all(Object.values(files).map((file) => readFile(file, 'utf8')));
  for (const source of sql) assert.doesNotMatch(source, /\b(drop\s+table|truncate\s+table|delete\s+from|drop\s+schema)\b/i);
  assert.match(sql[0], /create table if not exists public\.services/i);
  assert.match(sql[1], /alter policy leads_read_scoped/i);
  assert.match(sql[2], /alter policy customers_read_scoped/i);
});

test('migrations dependem somente das entidades anteriores e preservam o tenant ativo', async () => {
  const [catalog, guards, commercial] = await Promise.all(Object.values(files).map((file) => readFile(file, 'utf8')));
  assert.match(catalog, /public\.organizations/);
  assert.match(catalog, /public\.active_org_id\(\)/);
  assert.match(guards, /public\.active_org_id\(\)/);
  assert.match(guards, /alter policy customers_read_scoped/);
  assert.match(commercial, /public\.active_org_id\(\)/);
  assert.match(commercial, /public\.has_org_role\(organization_id,array\['admin','manager','commercial','viewer'\]\)/);
});

test('migration 030 substitui checks de modelos sem apagar tabelas ou dados', async () => {
  const sql = await readFile('migrations/postgres/030_safe_constraints.sql', 'utf8');
  assert.match(sql, /service_execution_models_code_check_v2/);
  assert.match(sql, /contract_items_execution_model_code_check_v2/);
  assert.match(sql, /service_operations_execution_model_code_check_v2/);
  assert.match(sql, /validate constraint/i);
  assert.match(sql, /drop constraint if exists/i);
  assert.doesNotMatch(sql, /drop\s+(table|schema|column)|truncate|delete\s+from/i);
});
