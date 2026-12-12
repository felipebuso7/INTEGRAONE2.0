import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/027_organization_branding.sql', import.meta.url), 'utf8');
const routes = await readFile(new URL('../src/branding.js', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/branding-ui.js', import.meta.url), 'utf8');
const portal = await readFile(new URL('../src/portal-ui.js', import.meta.url), 'utf8');
const server = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');

test('identidade do tenant possui persistência, histórico, RLS e Storage privado', () => {
  for (const marker of ['organizations', 'organization_branding_history', 'primary_color', 'secondary_color', 'organization_branding_history_read', 'organization_branding_history_insert']) assert.match(migration, new RegExp(marker));
  assert.doesNotMatch(migration, /drop\s+table|truncate\s+table|delete\s+from/i);
  assert.match(routes, /logoBase64/);
  assert.match(routes, /storageUpload/);
  assert.match(routes, /logoContentType/);
});

test('interface aplica identidade sem sucesso artificial', () => {
  for (const marker of ['/api/organizations/branding', 'Salvar identidade', 'Logo da organização', 'Supabase']) assert.match(ui, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(portal, /api\/portal\/branding/);
  assert.match(portal, /portalLogo/);
  assert.match(server, /integral-design-system/);
  assert.match(portal, /portal-primary/);
});
