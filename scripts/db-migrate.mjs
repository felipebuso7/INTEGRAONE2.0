import pg from 'pg';
import './load-project-env.mjs';
import { checkMigrationPlan, loadMigrationInventory } from './db-inventory.mjs';

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;
const inventory = await loadMigrationInventory();

console.log(`Inventário local: ${inventory.migrations.length} migrations (${inventory.migrations[0]?.version || '—'} → ${inventory.migrations.at(-1)?.version || '—'}).`);
if (inventory.duplicates.length) throw new Error(`Versões duplicadas: ${inventory.duplicates.map((item) => item.version).join(', ')}.`);
const unsafe = inventory.migrations.filter((item) => item.destructive);
if (unsafe.length) throw new Error(`Operação destrutiva proibida em: ${unsafe.map((item) => item.filename).join(', ')}.`);
if (!databaseUrl) {
  console.error('APLICAÇÃO BLOQUEADA — DATABASE_URL não está configurada. Supabase REST/anon não possui autorização para executar DDL. Nenhuma migration foi marcada como aplicada.');
  process.exit(2);
}

const client = new Client({ connectionString: databaseUrl, ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false } });
const historySql = `create table if not exists public.integralone_migration_history (
  version text primary key, filename text not null, checksum text not null,
  status text not null default 'applied' check (status in ('running','applied','failed')),
  started_at timestamptz not null default now(), applied_at timestamptz, duration_ms integer, error_message text
)`;
try {
  await client.connect();
  // Validate the whole plan before the first write, including history DDL.
  const exists = await client.query("select to_regclass('public.integralone_migration_history') as history");
  const known = exists.rows[0].history
    ? (await client.query('select version,filename,checksum,status from public.integralone_migration_history')).rows
    : [];
  const plan = checkMigrationPlan(inventory.migrations, known);
  if (plan.length) throw new Error(plan.join('\n'));
  await client.query(historySql);
  await client.query('alter table public.integralone_migration_history add column if not exists duration_ms integer');
  for (const migration of inventory.migrations) {
    const previous = await client.query('select checksum,status from public.integralone_migration_history where version=$1', [migration.version]);
    if (previous.rowCount && previous.rows[0].status === 'applied') {
      if (previous.rows[0].checksum !== migration.checksum) throw new Error(`Checksum divergente na migration ${migration.version} (${migration.filename}).`);
      console.log(`${migration.version}: já aplicada (${migration.filename})`);
      continue;
    }
    const startedAt = Date.now();
    await client.query(`insert into public.integralone_migration_history(version,filename,checksum,status,started_at,applied_at,duration_ms,error_message) values($1,$2,$3,'running',now(),null,null,null) on conflict(version) do update set filename=excluded.filename, checksum=excluded.checksum, status='running', started_at=now(), duration_ms=null, error_message=null`, [migration.version, migration.filename, migration.checksum]);
    await client.query('begin');
    try {
      await client.query(migration.sql);
      await client.query(`update public.integralone_migration_history set status='applied', applied_at=now(), duration_ms=$2, error_message=null where version=$1`, [migration.version, Date.now() - startedAt]);
      await client.query('commit');
      console.log(`${migration.version}: aplicada (${migration.filename})`);
    } catch (cause) {
      await client.query('rollback');
      await client.query(`update public.integralone_migration_history set status='failed', duration_ms=$2, error_message=$3 where version=$1`, [migration.version, Date.now() - startedAt, String(cause.message || cause)]);
      throw new Error(`Migration ${migration.version} falhou e foi registrada como failed: ${cause.message}`);
    }
  }
  console.log('APLICAÇÃO CONCLUÍDA — todas as migrations locais foram confirmadas na tabela de histórico.');
} finally {
  await client.end().catch(() => {});
}
