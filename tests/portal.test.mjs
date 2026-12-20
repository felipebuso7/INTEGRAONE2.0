import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/024_customer_portal.sql', import.meta.url), 'utf8');
const storageMigration = await readFile(new URL('../migrations/postgres/026_customer_portal_storage_versions.sql', import.meta.url), 'utf8');
const routes = await readFile(new URL('../src/portal.js', import.meta.url), 'utf8');
const page = await readFile(new URL('../src/portal-ui.js', import.meta.url), 'utf8');
const isoUi = await readFile(new URL('../src/portal-iso-unslop.js', import.meta.url), 'utf8');
test('portal possui membros externos, acesso por projeto, comentários, evidências, auditoria e RLS', () => {
  for (const table of ['customer_portal_members', 'customer_portal_project_access', 'customer_portal_comments', 'customer_portal_evidence', 'customer_portal_audit']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['portal_member_for_org', 'portal_has_project', 'enable row level security', 'projects_portal_read', 'project_tasks_portal_read', 'calendar_events_portal_read', 'documents_portal_read']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop\s+table|truncate\s+table|delete\s+from/i);
  assert.match(storageMigration, /document_versions_portal_read/);
  assert.match(storageMigration, /customer_portal_members/);
  assert.match(storageMigration, /integralone-documents/);
  assert.doesNotMatch(storageMigration, /drop\s+table|truncate\s+table|delete\s+from/i);
});
test('portal autentica externamente, restringe perfis e protege tarefas, comentários, evidências e downloads', () => {
  for (const marker of ['/api/portal/login', '/api/portal/tasks', '/api/portal/tasks/:id/status', '/api/portal/comments', '/api/portal/evidence', '/api/portal/documents/:id/download', '/api/portal/measurements/:id/decision', 'integral_portal_access_token', 'role_key', 'storageUpload', 'absoluteSignedUrl', 'Perfil visualizador não pode enviar comentários']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
  for (const marker of ['documentAllowed', 'allowedProjectIds', 'customer_id.eq', 'project_id.in']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  for (const marker of ['Portal do Cliente', 'Projetos autorizados', 'Tarefas', 'Documentos', 'Enviar evidência', 'Carregando', 'Baixar', 'Somente consulta']) assert.match(page, new RegExp(marker));
});

test('portal expõe a jornada de implantação somente para o cliente autenticado', () => {
  assert.match(routes, /GET \/api\/portal\/implementations/);
  assert.match(routes, /customer_id=eq/);
  assert.match(page, /Implantações e jornadas/);
});

test('portal ISO organiza norma contratada, fases, requisitos e próxima ação', () => {
  for (const marker of ['/api/portal/implementations', 'Normas ISO', 'Buscar requisito', 'Filtrar status', 'Próximo passo', 'Aguardando você', 'Requer correção', 'unslop by @heydamir']) assert.match(isoUi, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&')));
  assert.match(isoUi, /impl\.phases/);
  assert.match(isoUi, /clause\.requirements/);
  assert.match(isoUi, /req\.items/);
});
