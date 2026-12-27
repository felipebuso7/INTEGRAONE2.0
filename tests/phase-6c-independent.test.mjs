import test from 'node:test';
import assert from 'node:assert/strict';

const base = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const anon = process.env.SUPABASE_ANON_KEY;
// Keep the dedicated security test compatible with the canonical E2E names.
// Values remain process-local and are never logged or persisted by this test.
const aEmail = process.env.INTEGRAL_ONE_TEST_A_EMAIL || process.env.E2E_USER_A_EMAIL;
const aPassword = process.env.INTEGRAL_ONE_TEST_A_PASSWORD || process.env.E2E_USER_A_PASSWORD;
const bEmail = process.env.INTEGRAL_ONE_TEST_B_EMAIL || process.env.E2E_USER_B_EMAIL;
const bPassword = process.env.INTEGRAL_ONE_TEST_B_PASSWORD || process.env.E2E_USER_B_PASSWORD;
const credentialsReady = Boolean(base && anon && aEmail && aPassword && bEmail && bPassword);

async function supabase(path, { token, method = 'GET', body, prefer } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      apikey: anon,
      authorization: `Bearer ${token || anon}`,
      ...(prefer === undefined ? {} : { prefer }),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let payload = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
  return { status: response.status, payload };
}

async function signIn(email, password) {
  const result = await supabase('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(result.status, 200, `login falhou para ${email}: HTTP ${result.status}`);
  assert.ok(result.payload?.access_token, `login sem token para ${email}`);
  return result.payload;
}

async function organizationFor(token, userId) {
  const result = await supabase(`/rest/v1/user_active_organizations?user_id=eq.${encodeURIComponent(userId)}&select=organization_id`, { token });
  assert.equal(result.status, 200, `consulta da organização falhou: HTTP ${result.status}`);
  return result.payload?.[0]?.organization_id || null;
}

test('FASE 6C independente — isolamento, alteração cruzada, logout e perfis', { skip: credentialsReady ? false : 'credenciais A/B não configuradas; defina INTEGRAL_ONE_TEST_A_EMAIL/PASSWORD e INTEGRAL_ONE_TEST_B_EMAIL/PASSWORD' }, async () => {
  const [a, b] = await Promise.all([
    signIn(aEmail, aPassword),
    signIn(bEmail, bPassword),
  ]);
  const [orgA, orgB] = await Promise.all([
    organizationFor(a.access_token, a.user.id),
    organizationFor(b.access_token, b.user.id),
  ]);
  assert.ok(orgA && orgB, 'ambos os usuários precisam de organização ativa');
  assert.notEqual(orgA, orgB, 'os usuários A/B precisam estar em tenants distintos');

  const tenantA = await supabase(`/rest/v1/organizations?id=eq.${encodeURIComponent(orgA)}&select=id,name`, { token: a.access_token });
  const tenantB = await supabase(`/rest/v1/organizations?id=eq.${encodeURIComponent(orgB)}&select=id,name`, { token: b.access_token });
  assert.equal(tenantA.status, 200);
  assert.equal(tenantB.status, 200);
  assert.equal(tenantA.payload?.[0]?.id, orgA);
  assert.equal(tenantB.payload?.[0]?.id, orgB);
  for (const tenant of [tenantA, tenantB]) {
    const name = tenant.payload[0].name;
    const isDedicatedQa = new URL(base).hostname === 'zzxabfcavkkblzirlewc.supabase.co'
      && ['PPQG Homologação A', 'PPQG Homologação B'].includes(name);
    assert.ok(/\bE2E\b/i.test(name) || isDedicatedQa, 'Gravação recusada fora de organização E2E');
  }

  const testLead = await supabase('/rest/v1/leads', {
    token: a.access_token,
    method: 'POST',
    body: {
      organization_id: orgA,
      company_name: `Fase 6C isolamento ${Date.now()}`,
      contact_name: 'Contato de teste',
      status: 'active',
      stage: 'new',
      estimated_value: 0,
      created_by: a.user.id,
      updated_by: a.user.id,
    },
    prefer: 'return=representation',
  });
  assert.equal(testLead.status, 201);
  const leadA = testLead.payload?.[0]?.id;
  assert.ok(leadA, 'lead exclusivo do teste não foi criado');
  {
    const crossRead = await supabase(`/rest/v1/leads?id=eq.${encodeURIComponent(leadA)}&organization_id=eq.${encodeURIComponent(orgA)}&select=id`, { token: b.access_token });
    assert.ok([200, 401, 403].includes(crossRead.status), `resposta inesperada na leitura cruzada: HTTP ${crossRead.status}`);
    assert.equal(crossRead.payload?.length || 0, 0, `usuário B não pode ler lead do tenant A (A=${orgA}, B=${orgB}, userB=${b.user.id}, payload=${JSON.stringify(crossRead.payload)})`);
    const crossUpdate = await supabase(`/rest/v1/leads?id=eq.${encodeURIComponent(leadA)}&organization_id=eq.${encodeURIComponent(orgA)}`, { token: b.access_token, method: 'PATCH', body: { notes: 'cross-tenant-attempt' } });
    assert.ok([200, 204, 401, 403, 404].includes(crossUpdate.status), `resposta inesperada na alteração cruzada: HTTP ${crossUpdate.status}`);
    assert.equal(crossUpdate.payload?.length || 0, 0, 'alteração cruzada retornou registro');
    const crossDelete = await supabase(`/rest/v1/leads?id=eq.${encodeURIComponent(leadA)}&organization_id=eq.${encodeURIComponent(orgA)}`, { token: b.access_token, method: 'DELETE' });
    assert.ok([200, 204, 401, 403, 404].includes(crossDelete.status), `resposta inesperada na exclusão cruzada: HTTP ${crossDelete.status}`);
    assert.equal(crossDelete.payload?.length || 0, 0, 'exclusão cruzada retornou registro');
    const stillThere = await supabase(`/rest/v1/leads?id=eq.${encodeURIComponent(leadA)}&organization_id=eq.${encodeURIComponent(orgA)}&select=id`, { token: a.access_token });
    assert.equal(stillThere.status, 200);
    assert.equal(stillThere.payload?.[0]?.id, leadA, 'lead do tenant A foi alterado ou removido');
    const cleanup = await supabase(`/rest/v1/leads?id=eq.${encodeURIComponent(leadA)}&organization_id=eq.${encodeURIComponent(orgA)}`, { token: a.access_token, method: 'PATCH', body: { status: 'archived', archived_at: new Date().toISOString(), updated_by: a.user.id } });
    assert.ok([200, 204].includes(cleanup.status), `limpeza do lead de teste falhou: HTTP ${cleanup.status}`);
  }

  const logoutA = await supabase('/auth/v1/logout?scope=local', { token: a.access_token, method: 'POST' });
  assert.equal(logoutA.status, 204);
  const protectedAfterLogout = await supabase('/auth/v1/user', { token: a.access_token });
  assert.ok([401, 403].includes(protectedAfterLogout.status), `sessão permaneceu válida após logout: HTTP ${protectedAfterLogout.status}`);

  const profile = await supabase(`/rest/v1/organization_members?organization_id=eq.${encodeURIComponent(orgB)}&user_id=eq.${encodeURIComponent(b.user.id)}&select=profile_key,role_key`, { token: b.access_token });
  assert.equal(profile.status, 200);
  assert.ok(profile.payload?.[0], 'perfil operacional/comercial não localizado');
});
