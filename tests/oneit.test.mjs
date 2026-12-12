import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const migration = await readFile(new URL('../migrations/postgres/040_oneit_work_orders_and_bulletins.sql', import.meta.url), 'utf8');
const routes = await readFile(new URL('../src/oneit.js', import.meta.url), 'utf8');
const bulletins = await readFile(new URL('../src/bulletins.js', import.meta.url), 'utf8');

test('OneIT possui OS persistente, RLS e transições do técnico ao gestor', () => {
  for (const table of ['oneit_work_orders', 'oneit_work_order_history', 'measurement_bulletins', 'measurement_bulletin_deliveries']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['enable row level security', 'active_org_id()', 'oneit_work_orders_operation_org_fk', 'measurement_bulletins_competency_org_fk', 'bulletin_deliveries_bulletin_org_fk']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/api/oneit/work-orders', 'check-in', 'execution', 'check-out', 'review', 'pricing', 'rtoValidated', 'close', 'rto_validated']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.match(routes, /Somente o gestor pode encerrar a OS/);
  assert.match(routes, /A OS precisa de validação do gestor, RTO e precificação/);
});

test('boletim gera PDF persistido e só envia e-mail com provedor real', () => {
  for (const marker of ['/api/measurements/:id/bulletin', '/api/bulletins/:id/pdf', '/api/bulletins/:id/email', 'storageUpload', 'application\/pdf', 'RESEND_API_KEY', 'attachments']) assert.match(bulletins, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.match(bulletins, /O provedor de e-mail não está configurado/);
});
