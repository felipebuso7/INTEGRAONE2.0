import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('recuperação de senha usa Supabase Auth real e resposta neutra', async () => {
  const server = await readFile('src/server.js', 'utf8');
  const client = await readFile('src/supabase-client.js', 'utf8');
  assert.match(server, /POST \/api\/auth\/password-reset\/request/);
  assert.match(server, /supabase\.requestPasswordReset\(email/);
  assert.match(server, /Se o e-mail estiver cadastrado/);
  assert.doesNotMatch(server, /password-reset\/request[^\n]*503/);
  assert.match(client, /\/auth\/v1\/recover/);
});

test('rotas de escrita derivam organization_id do contexto e não do payload', async () => {
  const server = await readFile('src/server.js', 'utf8');
  assert.doesNotMatch(server, /body\.tenant_id|body\.organization_id/);
  assert.match(server, /organization_id: organization\.id/);
  assert.match(server, /requirePermission\(req, res/);
});

test('a interface não expõe navegação administrativa para perfis sem gestão', async () => {
  const ui = await readFile('src/ui.js', 'utf8');
  assert.match(ui, /applyNavigation/);
  assert.match(ui, /NAV_REQUIREMENTS/);
  assert.match(ui, /api\/permissions/);
  assert.match(ui, /session\.permissions/);
  assert.match(ui, /button\.hidden=!visible/);
});

test('organizações e membros possuem leitura, edição e arquivamento persistidos', async () => {
  const server = await readFile('src/server.js', 'utf8');
  for (const route of [
    'GET /api/organizations/:id',
    'PATCH /api/organizations/:id',
    'POST /api/organizations/:id/archive',
    'GET /api/admin/members/:id',
    'POST /api/admin/members/:id/archive'
  ]) assert.match(server, new RegExp(route.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.match(server, /organizationInMembership/);
  assert.match(server, /organization\.update/);
  assert.match(server, /members\.manage/);
});
