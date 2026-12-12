import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs';

const read = (file) => new Promise((resolve, reject) => readFile(new URL(file, import.meta.url), 'utf8', (error, data) => error ? reject(error) : resolve(data)));
const migration = await read('../migrations/postgres/021_professional_allocations.sql');
const routes = await read('../src/allocations.js');
const adjustmentsMigration = await read('../migrations/postgres/042_allocation_attendance_adjustments.sql');
const bulletinPortalMigration = await read('../migrations/postgres/051_allocation_bulletin_portal.sql');
const portalRoutes = await read('../src/portal.js');

test('alocações possuem vínculos, conflitos, competência, histórico e RLS', () => {
  for (const table of ['professional_allocations', 'allocation_absences', 'allocation_activities', 'allocation_occurrences', 'allocation_monthly_competencies', 'allocation_change_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['contract_id', 'project_id', 'technician_user_id', 'supervisor_user_id', 'allocation_competency_unique', 'prevent_closed_competency_change', 'prevent_closed_competency_row_change', 'allocation_competency_closed_guard', 'enable row level security']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend valida período, projeto/contrato, técnico, conflitos e organização', () => {
  for (const marker of ['/api/allocations', 'allocation.read', 'allocation.manage', 'conflict', 'professional_allocations', 'organization.id', 'closed']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
});

test('apontamentos, aprovações e ajustes financeiros são persistentes e vinculados à medição', () => {
  for (const table of ['allocation_attendance', 'allocation_adjustments']) assert.match(adjustmentsMigration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['attendance_status', 'planned_hours', 'worked_hours', 'additional_hours', 'manager_approved_by', 'client_approved_by', 'adjustment_type', 'client_credit', 'justification', 'idempotency_key', 'measurement_adjustment_id', 'approve_allocation_adjustment', 'allocation_adjustments_measurement_fk', 'enable row level security']) assert.match(adjustmentsMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/attendance', 'managerApproved', '/adjustments', '/approve', '/reject', 'measurement_competencies', 'idempotencyKey', 'allocation_attendance', 'allocation_adjustments']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\\.(tenantId|tenant_id|organizationId|organization_id)/);
});

test('ajustes aprovados são vinculados ao BM e o portal só vê/aprova o escopo autorizado', () => {
  for (const marker of ['bulletin_id', 'measurement_bulletin_allocation_link', 'allocation_adjustments_portal_read', 'allocation_attendance_portal_guard', 'allocation_attendance_portal_approve', 'prevent_portal_attendance_internal_changes']) assert.match(bulletinPortalMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['/api/portal/allocation-adjustments', '/api/portal/allocation-attendance/:id/approve', 'client_approved_by', 'customer_id']) assert.match(portalRoutes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(bulletinPortalMigration, /drop table|truncate table|delete from/i);
});

test('apontamentos e ajustes respeitam o período, encerramento e idempotência', () => {
  assert.match(routes, /A data do apontamento deve estar dentro do período da alocação/);
  assert.match(routes, /Já existe apontamento para esta alocação e data/);
  assert.match(routes, /A alocação encerrada não aceita ajustes/);
  assert.match(routes, /alreadyExists/);
});
