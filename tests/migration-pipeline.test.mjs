import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadMigrationInventory } from '../scripts/db-inventory.mjs';

test('inventário canônico encontra todas as migrations numeradas sem duplicidade destrutiva', async () => {
  const inventory = await loadMigrationInventory();
  assert.equal(inventory.migrations[0].version, '001');
  assert.equal(inventory.migrations.at(-1).version, String(inventory.migrations.length).padStart(3, '0'));
  for (const version of ['114','115','118','119']) assert.ok(inventory.migrations.some(row => row.version === version), version);
  assert.ok(inventory.migrations.length >= 64);
  assert.deepEqual(inventory.duplicates, []);
  assert.deepEqual(inventory.migrations.filter((row) => row.destructive), []);
  for (let index = 1; index < inventory.migrations.length; index += 1) assert.ok(inventory.migrations[index - 1].version < inventory.migrations[index].version);
});

test('runner só aplica por PostgreSQL e histórico com checksum', async () => {
  const runner = await readFile('scripts/db-migrate.mjs', 'utf8');
  const status = await readFile('scripts/db-status.mjs', 'utf8');
  const verify = await readFile('scripts/db-verify.mjs', 'utf8');
  assert.match(runner, /DATABASE_URL/);
  assert.match(runner, /integralone_migration_history/);
  assert.match(runner, /checksum/);
  assert.match(runner, /duration_ms/);
  assert.match(runner, /client\.query\(migration\.sql\)/);
  assert.doesNotMatch(runner, /fetch\([^\n]*ddl|rest\/v1.*\.sql/i);
  assert.match(status, /SCHEMA_ACESSIVEL_NAO_CONFIRMADA/);
  assert.match(verify, /pg_policies/);
  assert.match(verify, /relrowsecurity/);
});
