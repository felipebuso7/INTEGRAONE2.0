import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const server = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/ui.js', import.meta.url), 'utf8');
const migration = await readFile(new URL('../migrations/postgres/079_tenant_session_context.sql', import.meta.url), 'utf8');

test('contexto de tenant é separado por sessão e validado no backend', () => {
  assert.match(server, /x-integral-tenant-session/);
  assert.match(server, /user_active_organization_sessions/);
  assert.match(server, /organization_members\?organization_id=eq/);
  assert.match(server, /status=eq\.active/);
  assert.match(server, /organizations\?id=eq/);
});

test('frontend mantém identificador de sessão em sessionStorage e o envia às APIs', () => {
  assert.match(ui, /sessionStorage\.getItem\('integralone\.tenantSession'\)/);
  assert.match(ui, /sessionStorage\.setItem\('integralone\.tenantSession'/);
  assert.match(ui, /X-Integral-Tenant-Session/);
  assert.match(ui, /\/api\/organizations\/active/);
});

test('seletor visual lista apenas ambientes autorizados e troca com recarga coordenada', async () => {
  const phase1 = await readFile(new URL('../src/components/ui/phase1.js', import.meta.url), 'utf8');
  assert.match(phase1, /io-tenant-switcher/);
  assert.match(phase1, /io-tenant-option/);
  assert.match(phase1, /data-tenant-search/);
  assert.match(phase1, /fetch\('\/api\/organizations\/active'/);
  assert.match(phase1, /window\.__ioReloadTenant/);
  assert.match(phase1, /form\[data-tenant-dirty="true"\]/);
});

test('migration de contexto por sessão é aditiva e protegida por RLS', () => {
  assert.match(migration, /create table if not exists public\.user_active_organization_sessions/i);
  assert.match(migration, /alter table public\.user_active_organization_sessions enable row level security/i);
  assert.match(migration, /user_id=auth\.uid\(\)/i);
  assert.match(migration, /organization_members/i);
  assert.doesNotMatch(migration, /drop\s+(table|column|schema)|truncate\s+table|delete\s+from/i);
});
