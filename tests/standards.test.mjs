import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const migration = fs.readFileSync(new URL('../migrations/postgres/013_standards_master.sql', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
const routes = fs.readFileSync(new URL('../src/standards.js', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../src/standards-ui.js', import.meta.url), 'utf8');
const integrityMigration = fs.readFileSync(new URL('../migrations/postgres/043_norms_model_instance_integrity.sql', import.meta.url), 'utf8');
const adminMigration = fs.readFileSync(new URL('../migrations/postgres/053_standard_model_admin_fields.sql', import.meta.url), 'utf8');
const adminUi = fs.readFileSync(new URL('../src/standards-admin-enhancement.js', import.meta.url), 'utf8');
const autoApplicationMigration = fs.readFileSync(new URL('../migrations/postgres/054_auto_standard_implementation_on_contract.sql', import.meta.url), 'utf8');
const normalizedMigration = fs.readFileSync(new URL('../migrations/postgres/067_iso_normalized_foundation.sql', import.meta.url), 'utf8');

test('normas possuem hierarquia, escopo, histórico e constraints não destrutivas', () => {
  for (const table of ['standards', 'standard_phases', 'standard_clauses', 'standard_requirements', 'standard_items', 'standard_template_tasks', 'standard_expected_documents', 'standard_change_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  assert.match(migration, /scope in \('global', 'tenant'\)/);
  assert.match(migration, /match simple on delete cascade/);
  assert.doesNotMatch(migration, /match full on delete cascade/);
  assert.match(migration, /record_standard_change/);
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('normas têm autorização, tenant derivado e rotas persistentes', () => {
  assert.match(routes, /standards\.manage/);
  assert.match(routes, /organization_id: organization\.id/);
  assert.doesNotMatch(routes, /tenant_id\s*:/);
  for (const endpoint of ['/api/standards', '/api/standards/:id', '/api/standards/:id/history', '/api/standards/:id/versions', '/api/standards/:standardId/phases', '/api/standards/nodes/:type/:id']) assert.ok(server.includes(endpoint) || routes.includes(endpoint), endpoint);
  assert.match(routes, /record_standard_change/);
});

test('interface de normas oferece listagem, criação e visualização hierárquica', () => {
  for (const text of ['Normas e modelos', 'standardCreate', 'standardSearch', 'Estrutura hierárquica', 'Adicionar fase']) assert.match(ui, new RegExp(text));
  for (const field of ['standard-version', 'standard-status', 'standard-valid-from']) assert.match(ui, new RegExp(field));
});

test('cadastro administrativo confirma as cinco fases mesmo durante rollout da migration de trigger', () => {
  for (const phase of ['KICKOFF', 'PLANEJAMENTO', 'IMPLANTACAO', 'KIT_AUDITORIA', 'AUDITORIA']) assert.match(routes, new RegExp(phase));
  assert.match(routes, /ensureDefaultPhases/);
  assert.match(routes, /standard_phases\?standard_id=eq/);
});

test('modelo e implantação possuem snapshot, metadados operacionais e fases padrão automáticas', () => {
  for (const table of ['implementation_model_snapshots', 'implementation_item_responses', 'implementation_evidence', 'implementation_history']) assert.match(integrityMigration, new RegExp(`create table if not exists public\\.${table}`));
  for (const field of ['response_type', 'is_required', 'instructions', 'evidence_required', 'expected_document', 'accepted_extensions']) assert.match(integrityMigration, new RegExp(field));
  assert.match(integrityMigration, /ensure_standard_default_phases/);
  for (const phase of ['KICKOFF', 'PLANEJAMENTO', 'IMPLANTACAO', 'KIT_AUDITORIA', 'AUDITORIA']) assert.match(integrityMigration, new RegExp(phase));
  assert.match(integrityMigration, /capture_implementation_model_snapshot/);
  assert.match(integrityMigration, /source_standard_snapshot/);
  assert.match(integrityMigration, /enable row level security/);
  assert.doesNotMatch(integrityMigration, /drop table|truncate table|delete from/i);
});

test('cadastro administrativo expõe metadados do modelo, itens completos e proteção contra duplicidade', () => {
  for (const marker of ['valid_from', 'depends_on_item_id', 'standard_items_dependency_fk', 'prevent_duplicate_standard_item_title', 'standard_items_title_phase_guard']) assert.match(adminMigration, new RegExp(marker));
  for (const marker of ['responseTypes', 'validFrom', 'responseType', 'isRequired', 'evidenceRequired', 'maxFiles', 'acceptedExtensions', 'dependsOnItemId', 'data-node-duplicate']) assert.match(routes + adminUi, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&')));
  assert.match(routes, /POST \/api\/standards\/nodes\/:type\/:id\/duplicate/);
  assert.match(server, /standardsAdminEnhancementScript/);
  assert.doesNotMatch(adminMigration, /drop table|truncate table|delete from/i);
});

test('serviço ISO aplicado ao contrato cria implantação versionada automaticamente', () => {
  for (const marker of ['services_standard_fk', 'validate_service_standard_link', 'create_service_with_history_and_standard', 'update_service_with_history_and_standard', 'create_implementation_for_iso_contract_item', 'contract_items_auto_standard_implementation', 'create_implementation_from_standard_with_contract', 'standard_id']) assert.match(autoApplicationMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&')));
  assert.match(server, /create_service_with_history_and_standard/);
  assert.match(server, /p_standard_id/);
  assert.match(autoApplicationMigration, /after insert on public\.contract_items/);
  assert.match(autoApplicationMigration, /v_contract\.customer_id/);
  assert.doesNotMatch(autoApplicationMigration, /drop table|truncate table|delete from/i);
});

test('fundação ISO normalizada mantém vínculos, versionamento, papéis e RLS', () => {
  for (const table of ['standard_versions', 'standard_item_dependencies', 'standard_roles', 'standard_item_role_rules', 'service_standard_links', 'implementation_assignments', 'implementation_events']) assert.match(normalizedMigration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['source_standard_version_id', 'foreign key', 'enable row level security', 'active_org_id', 'has_org_role', 'standard_item_dependencies_not_self']) assert.match(normalizedMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&')));
  assert.doesNotMatch(normalizedMigration, /drop table|truncate table|delete from/i);
});
