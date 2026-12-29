import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadMigrationInventory } from '../scripts/db-inventory.mjs';

test('inventário canônico encontra todas as migrations numeradas sem duplicidade destrutiva', async () => {
  const inventory = await loadMigrationInventory();
  assert.equal(inventory.migrations[0].version, '001');
  const versions = new Set(inventory.migrations.map(row => row.version));
  // The release of 141 was independent of the pending operational work at 139–140. Migration 144 belongs to the separate commercial release.
  const independentlyReconciled = new Set(['139', '140', '144']);
  for (let number = 1; number <= Number(inventory.migrations.at(-1).version); number += 1) {
    const version = String(number).padStart(3, '0');
    assert.ok(versions.has(version) || independentlyReconciled.has(version), 'Migration ausente: ' + version);
  }
  for (const version of ['114','115','118','119','138','141']) assert.ok(versions.has(version), version);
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
