import pg from 'pg';
import './load-project-env.mjs';
import { loadMigrationInventory } from './db-inventory.mjs';

const { Client } = pg;
const inventory = await loadMigrationInventory();
const databaseUrl = process.env.DATABASE_URL;
const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_ANON_KEY;
const headers = key ? { apikey: key, authorization: `Bearer ${key}` } : null;
const tableProbe = new Map([
  ['001','organizations'],['002','leads'],['003','customers'],['004','customer_contacts'],['005','organization_members'],['007','services'],['013','standards'],['014','projects'],['016','implementations'],['017','contracts'],['019','service_execution_models'],['020','trainings'],['021','professional_allocations'],['022','calendar_events'],['023','documents'],['024','customer_portal_members'],['025','measurement_competencies'],['027','organization_branding_history'],['028','service_operations'],['029','operational_service_tasks'],['031','access_profiles'],['032','operational_service_tasks'],['033','project_task_dependencies'],['034','document_versions'],['036','calendar_agendas'],['037','user_onboarding_progress'],['038','lead_archive_events'],['039','audit_events'],['040','oneit_work_orders'],['041','leads'],['042','allocation_attendance'],['043','implementation_model_snapshots'],['044','training_journeys'],['045','contracts'],['047','service_execution_instances'],['048','trainings'],['049','measurement_competencies'],['050','professional_allocations'],['051','allocation_adjustments'],['052','implementations'],['053','standards'],['054','services'],['055','implementations'],['056','implementations'],['057','calendar_events'],['058','calendar_events']
]);
const firstCreatedTable = (row) => tableProbe.get(row.version) || row.sql.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z_][a-z0-9_]*)/i)?.[1] || null;
const result = new Map();
let historyAvailable = false;
let historySource = 'nao_disponivel';
let client = null;

if (databaseUrl) {
  client = new Client({ connectionString: databaseUrl, ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false } });
  await client.connect();
  try {
    const history = await client.query('select version,filename,checksum,status,applied_at,error_message from public.integralone_migration_history');
    historyAvailable = true;
    historySource = 'postgres_history';
    for (const row of history.rows) result.set(row.version, { ...row, source: 'postgres_history' });
  } catch (cause) { console.log(`HISTORICO_POSTGRES=NAO_DISPONIVEL (${cause.code || 'erro'})`); }
} else if (base && headers) {
  const historyResponse = await fetch(`${base}/rest/v1/integralone_migration_history?select=version,filename,checksum,status,applied_at,error_message`, { headers });
  if (historyResponse.ok) {
    historyAvailable = true;
    historySource = 'rest_history_limitado';
    for (const row of await historyResponse.json()) result.set(row.version, { ...row, source: 'rest_history' });
  } else console.log(`HISTORICO_REST=NAO_DISPONIVEL (${historyResponse.status}); estrutura não será confundida com migration aplicada.`);
}

console.log(`MIGRATIONS_LOCAIS=${inventory.migrations.length}`);
console.log(`HISTORICO_FONTE=${historySource}`);
console.log(`HISTORICO_CONFIAVEL=${historyAvailable && historySource === 'postgres_history' ? 'SIM' : 'NAO'}`);
if (inventory.duplicates.length) console.log(`DUPLICIDADES=${inventory.duplicates.map((item) => item.version).join(',')}`);
for (const migration of inventory.migrations) {
  const known = result.get(migration.version);
  if (known?.status === 'applied') {
    if (known.checksum !== migration.checksum) { console.log(`${migration.version}: DIVERGENCIA_CHECKSUM`); continue; }
    console.log(`${migration.version}: APLICADA_CONFIRMADA (${migration.filename})`); continue;
  }
  if (known?.status === 'failed') { console.log(`${migration.version}: FALHOU_NO_HISTORICO (${migration.filename})`); continue; }
  const probe = firstCreatedTable(migration);
  if (databaseUrl && client && probe) {
    const row = await client.query('select to_regclass($1) as table_name', [`public.${probe}`]);
    console.log(`${migration.version}: ${row.rows[0].table_name ? 'SCHEMA_ACESSIVEL_NAO_CONFIRMADA' : 'AUSENTE'} (${migration.filename}; probe=${probe})`);
  } else if (base && headers && probe) {
    const response = await fetch(`${base}/rest/v1/${probe}?select=*&limit=0`, { headers });
    console.log(`${migration.version}: ${response.ok ? 'SCHEMA_ACESSIVEL_NAO_CONFIRMADA' : response.status === 404 ? 'AUSENTE_OU_NAO_CONFIRMADA' : `NAO_VERIFICAVEL_HTTP_${response.status}`} (${migration.filename}; probe=${probe})`);
  } else console.log(`${migration.version}: NAO_VERIFICAVEL (${migration.filename})`);
}
if (client) await client.end();
if (!historyAvailable || inventory.duplicates.length) process.exitCode = 1;
