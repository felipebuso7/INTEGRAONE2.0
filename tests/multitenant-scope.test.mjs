import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/075_multitenant_profile_scope_hardening.sql', import.meta.url), 'utf8');
const projectsMigration = await readFile(new URL('../migrations/postgres/080_active_tenant_projects_scope.sql', import.meta.url), 'utf8');
const implementationRoutes = await readFile(new URL('../src/implementations.js', import.meta.url), 'utf8');

test('hardening de escopo usa permissões persistidas e cliente/projeto', () => {
  for (const marker of [
    'has_profile_scope',
    'has_profile_permission',
    'organization_profile_assignment_scopes',
    'implementations_read_scoped',
    'projects_read_scoped',
    'project_tasks_read_scoped',
    'integralone_documents_scoped_read',
    'active_org_id()'
  ]) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop\s+(table|column|schema)|truncate\s+table|delete\s+from/i);
});

test('rotas de implantação falham fechadas para perfis atribuídos sem escopo', () => {
  for (const marker of ['canAccessImplementation', 'implementation_assignments', 'organization_profile_assignments', 'return false']) {
    assert.match(implementationRoutes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.match(implementationRoutes, /organization_id=eq\.\$\{q\(current\.organization\.id\)/);
});

test('detalhe da implantação restringe a norma de origem ao tenant ativo', () => {
  assert.match(implementationRoutes, /standards\?id=eq\.\$\{q\(implementation\.source_standard_id\)\}&organization_id=eq\.\$\{q\(organization\.id\)\}/);
});

test('migration corretiva remove leitura por mera associação e exige tenant ativo em projetos', () => {
  assert.match(projectsMigration, /organization_id\s*=\s*public\.active_org_id\(\)/);
  assert.match(projectsMigration, /drop policy if exists projects_read_scoped/i);
  assert.match(projectsMigration, /drop policy if exists project_tasks_read_scoped/i);
  assert.doesNotMatch(projectsMigration, /drop\s+(table|column|schema)|truncate\s+table|delete\s+from/i);
});
