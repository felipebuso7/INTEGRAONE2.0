import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectRoot } from './load-project-env.mjs';

const migrationRoot = resolve(projectRoot, 'migrations/postgres');
const destructivePattern = /\b(drop\s+(?:table|schema|database)|truncate\b|delete\s+from)\b/i;
const versionPattern = /^(\d{3})_(.+)\.sql$/;

// Triagem conservadora, inclusive para DDL em blocos DO e funções.
export function reviewOperations(sql) {
  return [...new Set([...sql.matchAll(/\b(?:drop\s+(?:policy|constraint|trigger|function|table|column|index|schema|database|view|type|sequence|rule)|truncate|delete\s+from|disable\s+row\s+level\s+security)\b/gi)]
    .map(match => match[0].toUpperCase().replace(/\s+/g, ' ')))];
}

export function checkMigrationPlan(migrations, known) {
  const applied = new Map(known.map(row => [row.version, row]));
  const issues = [];
  for (const item of migrations) {
    const record = applied.get(item.version);
    if (record) {
      if (record.filename !== item.filename || record.checksum !== item.checksum || record.status !== 'applied')
        issues.push(item.version + ' histórico divergente ou incompleto');
      applied.delete(item.version);
    } else if (item.review.length) {
      issues.push(item.version + ' requer revisão de ' + item.review.join(', '));
    }
  }
  for (const version of applied.keys()) issues.push(version + ' sem arquivo local');
  return issues;
}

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
      objects: referencedObjects(sql), functions: functions(sql), review: reviewOperations(sql), sql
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
  console.log('REVISAO_DDL=' + inventory.migrations.filter(m => m.review.length).map(m => m.version).join(','));
  console.log(`OPERACOES_DESTRUTIVAS=${unsafe.length ? unsafe.map((item) => item.filename).join(',') : 'nenhuma'}`);
  for (const item of inventory.duplicates) console.log(`DUPLICADA ${item.version}: ${item.files.join(', ')}`);
  for (const item of inventory.functionConflicts) console.log(`REDEFINICAO ${item.name}: ${item.versions.join(' -> ')}`);
  if (inventory.duplicates.length || unsafe.length) process.exitCode = 2;
}
