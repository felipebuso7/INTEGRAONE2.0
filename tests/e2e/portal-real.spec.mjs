import { test, expect } from '@playwright/test';
import { loadEnvFile } from 'node:process';

try { loadEnvFile('.env.local'); } catch {}

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('Portal real: sessões, projetos, comentários, evidência, download e isolamento', async ({ browser, request }) => {
  test.setTimeout(120000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const base = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  test.skip(!base || !anon, 'Configuração Supabase ausente.');
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  const internalContext = await browser.newContext();
  const internalPage = await internalContext.newPage();
  let setup;
  let documentId;
  try {
    setup = await provisionPortalScenario(base, anon);
    test.skip(!setup, 'Não há cliente e projeto reais compatíveis para o portal no Tenant A.');

    expect((await pageA.request.get('/api/portal/session')).status()).toBe(401);
    await portalLogin(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await portalLogin(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    await internalLogin(internalPage, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    const documentResponse = await internalPage.request.post('/api/documents', { data: { title: `E2E Portal documento ${Date.now()}`, classification: 'E2E portal autorizado', customerId: setup.customerId, projectId: setup.projectId, clientVisible: true, fileName: 'portal-e2e.txt', contentType: 'text/plain', contentBase64: Buffer.from('evidência GED real do portal').toString('base64') } });
    expect(documentResponse.status()).toBe(201);
    documentId = (await documentResponse.json()).document.id;
    expect((await (await pageA.request.get('/api/portal/session')).json()).membership.role_key).toBe('manager');
    expect((await (await pageB.request.get('/api/portal/session')).json()).membership.role_key).toBe('operational');
    expect((await pageA.request.get('/api/portal/projects')).status()).toBe(200);
    expect((await pageB.request.get('/api/portal/projects')).status()).toBe(200);
    expect((await (await pageA.request.get('/api/portal/projects')).json()).projects).toBeTruthy();
    await pageA.reload();
    await expect(pageA.getByRole('heading', { name: 'Projetos autorizados' })).toBeVisible();

    const comment = await pageA.request.post('/api/portal/comments', { data: { projectId: setup.projectId, body: `E2E portal ${Date.now()}` } });
    expect(comment.status()).toBe(201);
    const evidence = await pageA.request.post('/api/portal/evidence', { data: { projectId: setup.projectId, title: `E2E evidência ${Date.now()}`, fileName: 'README.md', contentType: 'text/markdown', contentBase64: Buffer.from('# evidência real').toString('base64') } });
    expect(evidence.status()).toBe(201);
    expect((await pageA.request.get('/api/portal/evidence')).status()).toBe(200);
    if (documentId) {
      const download = await pageA.request.get(`/api/portal/documents/${documentId}/download`);
      expect(download.status()).toBe(200);
      const body = await download.json();
      expect(body.expiresIn).toBe(300);
      expect((await request.get(body.url)).status()).toBe(200);
    }
    expect((await pageB.request.post('/api/portal/comments', { data: { projectId: setup.projectId, body: `E2E operacional ${Date.now()}` } })).status()).toBe(201);
    if (setup.foreignProjectId) expect((await pageA.request.post('/api/portal/comments', { data: { projectId: setup.foreignProjectId, body: 'acesso cruzado' } })).status()).toBe(404);
    await pageA.request.post('/api/portal/logout', { data: {} });
    expect((await pageA.request.get('/api/portal/session')).status()).toBe(401);
  } finally {
    if (documentId) await internalPage.request.post(`/api/documents/${documentId}/archive`).catch(() => {});
    // Close pages before their contexts. This keeps teardown deterministic when
    // a portal request is still draining after logout, without changing any
    // product assertion or masking a functional failure.
    await Promise.allSettled([pageA.close(), pageB.close(), internalPage.close()]);
    await Promise.allSettled([contextA.close(), contextB.close(), internalContext.close()]);
  }
});

async function portalLogin(page, email, password) {
  await page.goto('/portal');
  await page.getByPlaceholder('E-mail').fill(email);
  await page.getByPlaceholder('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Projetos autorizados' })).toBeVisible();
}

async function provisionPortalScenario(base, anon) {
  const a = await auth(base, anon, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
  const b = await auth(base, anon, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
  if (!a || !b) return null;
  const orgs = await rest(base, anon, a.token, `organization_members?user_id=eq.${encodeURIComponent(a.user.id)}&status=eq.active&select=organization_id,role_key`);
  const org = orgs.find((row) => row.role_key === 'admin');
  if (!org) return null;
  const customers = await rest(base, anon, a.token, `customers?organization_id=eq.${org.organization_id}&status=neq.archived&select=id`);
  const projects = await rest(base, anon, a.token, `projects?organization_id=eq.${org.organization_id}&status=neq.archived&select=id,client_id`);
  const project = projects.find((candidate) => customers.some((customer) => customer.id === candidate.client_id));
  if (!project) return null;
  const customerId = project.client_id;
  const projectId = project.id;
  const existing = await rest(base, anon, a.token, `customer_portal_members?organization_id=eq.${org.organization_id}&customer_id=eq.${customerId}&user_id=in.(${a.user.id},${b.user.id})&select=*`);
  const ensureMember = async (user, role) => existing.find((row) => row.user_id === user.id) || (await restPost(base, anon, a.token, 'customer_portal_members', { organization_id: org.organization_id, customer_id: customerId, user_id: user.id, role_key: role, status: 'active', created_by: a.user.id, updated_by: a.user.id }))[0];
  const memberA = await ensureMember(a.user, 'manager');
  const memberB = await ensureMember(b.user, 'operational');
  if (!memberA || !memberB) return null;
  for (const member of [memberA, memberB]) {
    const access = await rest(base, anon, a.token, `customer_portal_project_access?portal_member_id=eq.${member.id}&project_id=eq.${projectId}&select=id`);
    if (!access[0]) await restPost(base, anon, a.token, 'customer_portal_project_access', { organization_id: org.organization_id, portal_member_id: member.id, project_id: projectId, created_by: a.user.id });
  }
  const otherOrg = (await rest(base, anon, b.token, `organization_members?user_id=eq.${encodeURIComponent(b.user.id)}&status=eq.active&select=organization_id`)).find((row) => row.organization_id !== org.organization_id);
  const foreign = otherOrg ? (await rest(base, anon, b.token, `projects?organization_id=eq.${otherOrg.organization_id}&status=neq.archived&select=id&limit=1`))[0] : null;
  return { projectId, customerId, foreignProjectId: foreign?.id || null };
}

async function internalLogin(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^(Dashboard|Minha conta)$/ })).toBeVisible();
}

async function auth(base, anon, email, password) {
  const response = await fetch(`${base}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!response.ok) return null;
  const body = await response.json();
  return { token: body.access_token, user: body.user };
}
async function rest(base, anon, token, path) { const response = await fetch(`${base}/rest/v1/${path}`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } }); return response.ok ? response.json() : []; }
async function restPost(base, anon, token, table, body) { const response = await fetch(`${base}/rest/v1/${table}`, { method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${token}`, 'content-type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(body) }); return response.ok ? response.json() : []; }
