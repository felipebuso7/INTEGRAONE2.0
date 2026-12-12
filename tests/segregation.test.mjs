import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PERMISSIONS, PROFILE_MATRIX, ROLES } from '../src/security.js';

test('matriz de segregação contém os nove perfis obrigatórios', () => {
  assert.deepEqual(Object.keys(PROFILE_MATRIX).sort(), [
    'auditor', 'client_viewer', 'commercial', 'consultant', 'finance',
    'master_admin', 'operational', 'organization_admin', 'project_manager'
  ].sort());
  assert.deepEqual(ROLES, ['admin', 'manager', 'commercial', 'operational', 'viewer']);
});

test('comercial não herda acesso operacional, ISO, GED administrativo ou medições', () => {
  const forbidden = [
    'standards.read', 'standards.manage', 'projects.manage', 'implementations.read',
    'implementations.manage', 'documents.manage', 'documents.approve',
    'allocation.read', 'allocation.manage', 'measurements.read', 'measurements.manage',
    'measurements.review', 'service_operations.read', 'service_operations.manage',
    'training.read', 'training.manage'
  ];
  for (const permission of forbidden) assert.equal(PERMISSIONS.commercial.includes(permission), false, permission);
  for (const permission of ['crm.leads.read', 'crm.leads.create', 'crm.leads.update', 'crm.customers.read', 'crm.contacts.manage', 'contracts.read']) {
    assert.equal(PERMISSIONS.commercial.includes(permission), true, permission);
  }
});

test('perfis novos usam associação persistida, sem alias inseguro', () => {
  for (const key of ['finance', 'consultant', 'auditor', 'project_manager', 'client_viewer']) {
    assert.equal(PROFILE_MATRIX[key].persistedRole, 'profile_assignment', key);
    assert.equal(PROFILE_MATRIX[key].enforcement, 'backend_and_rls');
  }
});

test('navegação usa permissões do backend e não apenas ocultação administrativa', async () => {
  const ui = await readFile(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /NAV_REQUIREMENTS/);
  assert.match(ui, /api\/permissions/);
  assert.match(ui, /session\.permissions/);
  assert.match(ui, /navigationObserver/);
  assert.match(ui, /location\.href='\/portal'/);
});

test('migration de perfis persistidos possui catálogo, associação, escopo, auditoria e RLS', async () => {
  const sql = await readFile('migrations/postgres/031_persisted_profiles_scopes.sql', 'utf8');
  for (const marker of ['access_profiles', 'organization_profile_assignments', 'organization_profile_assignment_scopes', 'organization_profile_assignment_history', 'has_profile_scope', 'enable row level security', 'profile_assignment_history_trigger']) assert.match(sql, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  assert.doesNotMatch(sql, /drop\s+(table|schema|column)|truncate|delete\s+from/i);
});
