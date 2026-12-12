import pg from 'pg';
import './load-project-env.mjs';
import { loadMigrationInventory } from './db-inventory.mjs';

const { Client } = pg;
const inventory = await loadMigrationInventory();
if (inventory.duplicates.length) throw new Error(`DUPLICIDADES LOCAIS: ${inventory.duplicates.map((item) => item.version).join(', ')}`);
if (inventory.migrations.some((item) => item.destructive)) throw new Error('REPARO BLOQUEADO — existe operação destrutiva no inventário.');
if (!process.env.DATABASE_URL) {
  console.error('REPARO BLOQUEADO — DATABASE_URL ausente. O script não marca migration como aplicada e não executa SQL por REST.');
  console.log('Ação necessária: configurar uma conexão PostgreSQL administrativa segura do projeto correto e executar npm run db:repair novamente.');
  process.exit(2);
}
const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false } });
try {
  await client.connect();
  const history = await client.query('select version,filename,checksum,status from public.integralone_migration_history');
  const remote = new Map(history.rows.map((row) => [row.version, row]));
  const missing = inventory.migrations.filter((row) => !remote.has(row.version));
  const failed = history.rows.filter((row) => row.status === 'failed');
  const divergent = inventory.migrations.filter((row) => remote.get(row.version)?.status === 'applied' && remote.get(row.version).checksum !== row.checksum);
  console.log(`AUSENTES_NO_HISTORICO=${missing.map((row) => row.version).join(',') || 'nenhuma'}`);
  console.log(`FALHAS_REGISTRADAS=${failed.map((row) => row.version).join(',') || 'nenhuma'}`);
  console.log(`CHECKSUMS_DIVERGENTES=${divergent.map((row) => row.version).join(',') || 'nenhuma'}`);
  if (divergent.length) { console.error('REPARO BLOQUEADO — checksum divergente exige revisão humana; nenhum registro foi alterado.'); process.exitCode = 2; }
  else if (missing.length || failed.length) console.log('REPARO NECESSÁRIO — execute npm run db:apply para aplicar apenas o que não tem confirmação; nenhuma migration foi marcada artificialmente.');
  else console.log('REPARO NÃO NECESSÁRIO — histórico íntegro.');
} finally { await client.end().catch(() => {}); }
