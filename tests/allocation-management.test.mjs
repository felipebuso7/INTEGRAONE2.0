import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const migration = await read('../migrations/postgres/050_allocation_management_fields.sql');
const routes = await read('../src/allocations.js');
const ui = await read('../src/allocation-management-ui.js');
const server = await read('../src/server.js');

test('alocação possui vínculos persistidos e validação de tenant/contrato/serviço', () => {
  for (const marker of ['customer_id uuid', 'service_id uuid', 'service_execution_instance_id uuid', 'workflow_status', 'kickoff jsonb', 'planning jsonb', 'journey jsonb', 'allocations_customer_org_fk', 'allocations_service_org_fk', 'validate_professional_allocation_links', 'enable row level security']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), `marker ausente: ${marker}`);
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('API exige cliente, contrato, serviço contratado, projeto e técnico sem aceitar tenant do payload', () => {
  for (const marker of ['validateManagementLinks', 'customerId', 'serviceId', 'serviceExecutionInstanceId', 'workflowStatus', 'allocation.manage', 'Conflito de período', 'allocation_change_history']) assert.ok(routes.includes(marker), `marker ausente: ${marker}`);
  assert.doesNotMatch(routes, /body\.organizationId|body\.organization_id/);
});

test('tela oferece criação, planejamento, visões por escopo, calendário e jornada', () => {
  for (const marker of ['Nova alocação', 'Cliente', 'Contrato', 'Serviço contratado', 'Obra ou departamento', 'Escala', 'Período', 'Necessidade do cliente', 'Planejamento operacional', 'Por cliente', 'Por obra', 'Por técnico', 'Calendário de períodos', '/api/allocations']) assert.ok(ui.includes(marker), `marker ausente: ${marker}`);
  assert.match(server, /allocationManagementUiScript/);
});
