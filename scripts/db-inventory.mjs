import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectRoot } from './load-project-env.mjs';

const migrationRoot = resolve(projectRoot, 'migrations/postgres');
const destructivePattern = /\b(drop\s+(?:table|schema|database)|truncate\b|delete\s+from)\b/i;
const versionPattern = /^(\d{3})_(.+)\.sql$/;

function referencedObjects(sql) {
  return [...new Set([
    ...[...sql.matchAll(/public\.([a-z_][a-z0-9_]*)/gi)].map((match) => match[1]),
    ...[...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/gi)].map((match) => match[1])
  ])];
}

function functions(sql) {
  return [...new Set([...sql.matchAll(/(?:create|replace)\s+function\s+public\.([a-z_][a-z0-9_]*)/gi)].map((match) => match[1]))];
}

export async function loadMigrationInventory() {
  const names = (await readdir(migrationRoot)).filter((name) => versionPattern.test(name)).sort();
  const rows = [];
  const byVersion = new Map();
  for (const name of names) {
    const match = versionPattern.exec(name);
    const sql = await readFile(resolve(migrationRoot, name), 'utf8');
    const row = {
      version: match[1], filename: name, checksum: createHash('sha256').update(sql).digest('hex'),
      bytes: Buffer.byteLength(sql), destructive: destructivePattern.test(sql),
      objects: referencedObjects(sql), functions: functions(sql), sql
    };
    rows.push(row);
    if (!byVersion.has(row.version)) byVersion.set(row.version, []);
    byVersion.get(row.version).push(row);
  }
  const duplicates = [...byVersion.entries()].filter(([, items]) => items.length > 1).map(([version, items]) => ({ version, files: items.map((item) => item.filename) }));
  const functionOwners = new Map();
  for (const row of rows) for (const name of row.functions) {
    if (!functionOwners.has(name)) functionOwners.set(name, []);
    functionOwners.get(name).push(row.version);
  }
  const functionConflicts = [...functionOwners.entries()].filter(([, versions]) => versions.length > 1).map(([name, versions]) => ({ name, versions }));
  return { root: migrationRoot, migrations: rows, duplicates, functionConflicts };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const inventory = await loadMigrationInventory();
  console.log(`MIGRATIONS_LOCAIS=${inventory.migrations.length}`);
  console.log(`VERSAO_INICIAL=${inventory.migrations[0]?.version || 'nenhuma'}`);
  console.log(`VERSAO_FINAL=${inventory.migrations.at(-1)?.version || 'nenhuma'}`);
  console.log(`DUPLICIDADES=${inventory.duplicates.length}`);
  console.log(`FUNCOES_REDEFINIDAS=${inventory.functionConflicts.length}`);
  const unsafe = inventory.migrations.filter((item) => item.destructive);
  console.log(`OPERACOES_DESTRUTIVAS=${unsafe.length ? unsafe.map((item) => item.filename).join(',') : 'nenhuma'}`);
  for (const item of inventory.duplicates) console.log(`DUPLICADA ${item.version}: ${item.files.join(', ')}`);
  for (const item of inventory.functionConflicts) console.log(`REDEFINICAO ${item.name}: ${item.versions.join(' -> ')}`);
  if (inventory.duplicates.length || unsafe.length) process.exitCode = 2;
}
