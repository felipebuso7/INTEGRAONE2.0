import pg from 'pg';
import './load-project-env.mjs';
import { loadMigrationInventory } from './db-inventory.mjs';

const { Client } = pg;
const inventory = await loadMigrationInventory();
const requiredRlsTables = ['organizations','organization_members','leads','customers','services','contracts','projects','project_tasks','calendar_events','documents','implementations','trainings','professional_allocations','measurement_competencies','measurement_bulletins'];
const databaseUrl = process.env.DATABASE_URL;
if (inventory.duplicates.length) throw new Error(`DUPLICIDADES LOCAIS: ${inventory.duplicates.map((item) => item.version).join(', ')}`);
if (inventory.migrations.some((item) => item.destructive)) throw new Error('OPERAÇÃO DESTRUTIVA LOCAL: revisão obrigatória.');
if (!databaseUrl) {
  console.error('VERIFICAÇÃO REMOTA BLOQUEADA — DATABASE_URL ausente. REST anônimo não confirma histórico, constraints, índices, RLS ou policies.');
  console.log(`CHECK_LOCAL_MIGRATIONS=${inventory.migrations.length}`);
  console.log('CHECK_REMOTE_SCHEMA=NAO_EXECUTADO');
  process.exit(2);
}
const client = new Client({ connectionString: databaseUrl, ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false } });
try {
  await client.connect();
  const history = await client.query('select version,checksum,status from public.integralone_migration_history order by version');
  const byVersion = new Map(history.rows.map((row) => [row.version, row]));
  const problems = [];
  for (const migration of inventory.migrations) {
    const row = byVersion.get(migration.version);
    if (!row || row.status !== 'applied') problems.push(`${migration.version}:sem_aplicacao_confirmada`);
    else if (row.checksum !== migration.checksum) problems.push(`${migration.version}:checksum_divergente`);
  }
  const tables = await client.query(`select c.relname, c.relrowsecurity, count(p.policyname)::int as policies from pg_class c join pg_namespace n on n.oid=c.relnamespace left join pg_policies p on p.schemaname=n.nspname and p.tablename=c.relname where n.nspname='public' and c.relkind='r' group by c.relname,c.relrowsecurity`);
  const tableMap = new Map(tables.rows.map((row) => [row.relname, row]));
  for (const table of requiredRlsTables) { const row = tableMap.get(table); if (!row) problems.push(`${table}:tabela_ausente`); else if (!row.relrowsecurity || row.policies < 1) problems.push(`${table}:RLS_OU_POLICY_AUSENTE`); }
  const constraints = await client.query(`select count(*)::int as total from pg_constraint c join pg_namespace n on n.oid=c.connamespace where n.nspname='public'`);
  console.log(`HISTORICO=${history.rows.length}/${inventory.migrations.length}`);
  console.log(`TABELAS_PUBLICAS=${tables.rows.length}`);
  console.log(`CONSTRAINTS_PUBLICAS=${constraints.rows[0].total}`);
  console.log(`RLS_POLICY_PROBLEMAS=${problems.length}`);
  for (const problem of problems) console.log(`PROBLEMA ${problem}`);
  if (problems.length) process.exitCode = 1; else console.log('VERIFICAÇÃO CONCLUÍDA — histórico, schema e RLS/policies confirmados.');
} finally { await client.end().catch(() => {}); }
