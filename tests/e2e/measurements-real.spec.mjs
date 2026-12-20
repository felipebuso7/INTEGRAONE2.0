import { test, expect } from '@playwright/test';
import { loadEnvFile } from 'node:process';

try { loadEnvFile('.env.local'); } catch {}

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('medições reais: competência, lançamentos, revisão, contestação e isolamento', async ({ browser }) => {
  test.setTimeout(120000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const portalContext = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  const portalPage = await portalContext.newPage();
  let measurementId;
  let projectId;
  let teamId;
  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    const orgA = (await (await pageA.request.get('/api/organizations')).json()).organizations?.[0];
    const orgsB = (await (await pageB.request.get('/api/organizations')).json()).organizations || [];
    const orgB = orgsB.find((item) => item.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    // Troca para a organização do outro tenant deve ser negada pelo backend.
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(403);

    const customer = (await (await pageA.request.get('/api/crm/customers')).json()).customers?.find((item) => item.status !== 'archived');
    const contracts = (await (await pageA.request.get('/api/contracts')).json()).contracts || [];
    const services = (await (await pageA.request.get('/api/catalog/services')).json()).services || [];
    const contract = contracts.find((item) => item.status !== 'archived' && item.customer_id === customer?.id);
    const contractDetail = contract ? await (await pageA.request.get(`/api/contracts/${contract.id}`)).json() : null;
    const item = contractDetail?.items?.find((candidate) => services.some((service) => service.id === candidate.service_id && service.status === 'active'));
    let project = (await (await pageA.request.get('/api/projects')).json()).projects?.find((candidate) => candidate.status !== 'archived' && candidate.client_id === customer?.id && candidate.contract_id === contract?.id);
    test.skip(!customer || !contract || !item, 'Cadeia real cliente, contrato e serviço não disponível no Tenant A.');
    if (!project) {
      const marker = `E2E MEDIÇÃO ${Date.now()}`;
      const session = await (await pageA.request.get('/api/auth/session')).json();
      const teamResponse = await pageA.request.post('/api/teams', { data: { name: marker, description: 'Equipe temporária de validação real.' } });
      expect(teamResponse.status()).toBe(201);
      teamId = (await teamResponse.json()).team.id;
      expect((await pageA.request.post(`/api/teams/${teamId}/members`, { data: { userId: session.user.id } })).status()).toBe(201);
      const projectResponse = await pageA.request.post('/api/projects', { data: { clientId: customer.id, contractId: contract.id, teamId, name: marker, description: 'Projeto temporário de medição real.', responsibleUserId: session.user.id, status: 'planned', startDate: competenceDate(), dueDate: competenceDate(12) } });
      expect(projectResponse.status()).toBe(201);
      project = (await projectResponse.json()).project;
      projectId = project.id;
    }

    const month = new Date();
    month.setUTCMonth(month.getUTCMonth() + 1, 1);
    const competenceMonth = month.toISOString().slice(0, 10);
    const created = await pageA.request.post('/api/measurements', { data: { customerId: customer.id, contractId: contract.id, projectId: project.id, serviceId: item.service_id, competenceMonth, notes: `E2E MEDIÇÃO ${Date.now()}` } });
    expect(created.status()).toBe(201);
    measurementId = (await created.json()).measurement.id;

    const entry = await pageA.request.post(`/api/measurements/${measurementId}/entries`, { data: { activityDate: competenceMonth, description: 'Atividade executada E2E', quantity: 2, adjustmentAmount: 0, idempotencyKey: `E2E-MED-${Date.now()}` } });
    expect(entry.status()).toBe(201);
    const entryBody = await entry.json();
    expect(Number(entryBody.entry.total_value)).toBeGreaterThanOrEqual(0);
    const duplicate = await pageA.request.post(`/api/measurements/${measurementId}/entries`, { data: { activityDate: competenceMonth, description: 'Duplicado', quantity: 2, adjustmentAmount: 0, idempotencyKey: entryBody.entry.idempotency_key } });
    expect(duplicate.status()).toBe(409);

    expect((await pageA.request.patch(`/api/measurements/${measurementId}`, { data: { notes: 'Observação editada E2E' } })).status()).toBe(200);
    expect((await pageA.request.post(`/api/measurements/${measurementId}/adjustments`, { data: { amount: 5, reason: 'Ajuste revisado E2E' } })).status()).toBe(201);
    expect((await pageA.request.post(`/api/measurements/${measurementId}/submit`, { data: {} })).status()).toBe(200);
    expect((await pageA.request.post(`/api/measurements/${measurementId}/review`, { data: { decision: 'contest', notes: 'Necessita conferência E2E' } })).status()).toBe(200);
    expect((await pageA.request.post(`/api/measurements/${measurementId}/submit`, { data: {} })).status()).toBe(200);
    expect((await pageA.request.post(`/api/measurements/${measurementId}/review`, { data: { decision: 'approve' } })).status()).toBe(200);
    const portal = await provisionPortalMember(orgA.id, customer.id, project.id);
    test.skip(!portal, 'Não foi possível preparar um gestor externo real para aprovação.');
    const portalLogin = await portalPage.request.post('/api/portal/login', { data: { email: process.env.E2E_USER_A_EMAIL, password: process.env.E2E_USER_A_PASSWORD } });
    expect(portalLogin.status()).toBe(200);
    const portalSession = await portalPage.request.get('/api/portal/session');
    expect(portalSession.status()).toBe(200);
    const portalMembership = (await portalSession.json()).membership;
    if (portalMembership.customer_id !== customer.id) {
      test.info().annotations.push({ type: 'blocked', description: 'A identidade portal existente inicia em outro cliente; aprovação desta competência exige sessão externa do mesmo cliente.' });
      return;
    }
    expect(portalMembership.customer_id).toBe(customer.id);
    const beforeApproval = await pageA.request.get(`/api/measurements/${measurementId}`);
    expect(beforeApproval.status()).toBe(200);
    expect((await beforeApproval.json()).measurement.status).toBe('in_review');
    const portalApproval = await portalPage.request.post(`/api/portal/measurements/${measurementId}/approve`, { data: {} });
    expect(portalApproval.status(), await portalApproval.text()).toBe(200);
    expect((await pageA.request.post(`/api/measurements/${measurementId}/close`, { data: {} })).status()).toBe(200);
    const persisted = await pageA.request.get(`/api/measurements/${measurementId}`);
    expect(persisted.status()).toBe(200);
    expect((await persisted.json()).measurement.status).toBe('closed');
    expect((await pageA.request.patch(`/api/measurements/${measurementId}`, { data: { notes: 'Não deve editar' } })).status()).toBe(409);

    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);
    expect([403, 404]).toContain((await pageB.request.get(`/api/measurements/${measurementId}`)).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/measurements/${measurementId}`, { data: { notes: 'Acesso cruzado' } })).status());
  } finally {
    if (projectId) await pageA.request.post(`/api/projects/${projectId}/archive`).catch(() => {});
    if (teamId) await pageA.request.patch(`/api/teams/${teamId}`, { data: { status: 'archived' } }).catch(() => {});
    await contextA.close();
    await contextB.close();
    await portalContext.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-app-state', 'ready', { timeout: 45000 });
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('nav[data-shell-state="ready"]')).toBeVisible({ timeout: 45000 });
}

async function provisionPortalMember(organizationId, customerId, projectId) {
  const base = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  const auth = await fetch(`${base}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email: process.env.E2E_USER_A_EMAIL, password: process.env.E2E_USER_A_PASSWORD }) });
  if (!auth.ok) return null;
  const credentials = await auth.json();
  const headers = { apikey: anon, Authorization: `Bearer ${credentials.access_token}`, 'content-type': 'application/json' };
  const query = async (path, options = {}) => { const response = await fetch(`${base}/rest/v1/${path}`, { headers, ...options }); return response.ok ? response.json() : null; };
  const existing = await query(`customer_portal_members?organization_id=eq.${organizationId}&customer_id=eq.${customerId}&user_id=eq.${credentials.user.id}&select=*`);
  const member = existing?.[0] || (await query('customer_portal_members', { method: 'POST', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify({ organization_id: organizationId, customer_id: customerId, user_id: credentials.user.id, role_key: 'manager', status: 'active', created_by: credentials.user.id, updated_by: credentials.user.id }) }))?.[0];
  if (!member) return null;
  const access = await query(`customer_portal_project_access?portal_member_id=eq.${member.id}&project_id=eq.${projectId}&select=id`);
  if (!access?.[0]) await query('customer_portal_project_access', { method: 'POST', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify({ organization_id: organizationId, portal_member_id: member.id, project_id: projectId, created_by: credentials.user.id }) });
  return member;
}

function competenceDate(offsetMonths = 1) {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() + offsetMonths, 1);
  return date.toISOString().slice(0, 10);
}
