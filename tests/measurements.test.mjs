import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/025_measurements.sql', import.meta.url), 'utf8');
const routes = await readFile(new URL('../src/measurements.js', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/measurements-ui.js', import.meta.url), 'utf8');
const portal = await readFile(new URL('../src/portal.js', import.meta.url), 'utf8');

test('migration de medições tem entidades, vínculos e estados', () => {
  for (const table of ['measurement_competencies', 'measurement_entries', 'measurement_adjustments', 'measurement_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['measurement_competencies_unique', 'measurement_entries_idempotency_unique', "'client_approved'", "'closed'", 'measurement_recalculate_totals', 'measurement_competency_guard', 'measurement_closed_guard', 'enable row level security', 'measurement_history_portal_insert']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
});

test('migration protege totais, histórico e competência encerrada', () => {
  assert.match(migration, /sum\(a\.amount\)/);
  assert.match(migration, /before insert or update or delete on public\.measurement_entries/);
  assert.match(migration, /before insert or update or delete on public\.measurement_adjustments/);
  assert.match(migration, /Os vínculos da competência não podem ser alterados/);
  assert.doesNotMatch(migration, /drop\s+table|truncate\s+|delete\s+from/i);
});

test('backend implementa cadeia contratual, idempotência e transições', () => {
  for (const marker of ['/api/measurements', '/entries', '/submit', '/review', '/adjustments', '/close', 'measurements.read', 'measurements.manage', 'measurements.review', 'contract_items', 'idempotencyKey', 'client_approved', 'closed', 'organization.id']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.organizationId|body\.tenantId/);
});

test('CRUD de lançamentos e interface do fluxo operacional estão expostos', () => {
  for (const marker of ['PATCH /api/measurements/:id', 'PATCH /api/measurements/:id/entries/:entryId', 'DELETE /api/measurements/:id/entries/:entryId']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['entryCreate', 'adjustmentCreate', 'data-measurement-review', 'data-measurement-contest', 'data-measurement-close', 'Histórico', 'Carregando medições']) assert.match(ui, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
});

test('portal possui aprovação real do cliente', () => {
  for (const marker of ['/api/portal/measurements/:id/approve', "role_key !== 'manager'", 'client_approved', 'measurement_history']) assert.match(portal, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
});
