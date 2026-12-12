import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('runtime não contém adaptador SQLite', async () => {
  const source = await readFile('src/server.js', 'utf8');
  const client = await readFile('src/supabase-client.js', 'utf8');
  assert.doesNotMatch(source, /sqlite|DatabaseSync/i);
  assert.match(client, /SUPABASE_URL/);
  assert.match(client, /SUPABASE_ANON_KEY/);
});

test('consulta real ao Supabase', async () => {
  const url = `${process.env.SUPABASE_URL}/rest/v1/organizations?select=id&limit=1`;
  const response = await fetch(url, { headers: { apikey: process.env.SUPABASE_ANON_KEY, authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}` } });
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(await response.json()));
});

const integrationEmail = process.env.INTEGRAL_ONE_TEST_EMAIL || process.env.E2E_USER_A_EMAIL;
const integrationPassword = process.env.INTEGRAL_ONE_TEST_PASSWORD || process.env.E2E_USER_A_PASSWORD;
const hasTestUser = integrationEmail && integrationPassword;
test('login real do usuário de integração', { skip: hasTestUser ? false : 'credenciais de teste reais não configuradas' }, async () => {
  const response = await fetch(`${process.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: process.env.SUPABASE_ANON_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ email: integrationEmail, password: integrationPassword }) });
  assert.equal(response.status, 200);
});
