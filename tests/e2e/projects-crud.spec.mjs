import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('projetos reais: vínculo, tarefas, progresso, CRUD e isolamento', async ({ browser }) => {
  test.setTimeout(150000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let categoryId;
  let customerId;
  let contractId;
  let teamId;
  let projectId;
  const serviceIds = [];

  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    const orgsA = (await (await pageA.request.get('/api/organizations')).json()).organizations;
    const orgsB = (await (await pageB.request.get('/api/organizations')).json()).organizations;
    const orgA = orgsA[0];
    const orgB = orgsB.find((organization) => organization.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(403);

    const marker = `E2E PROJETO ${Date.now()}`;
    const categoryResponse = await pageA.request.post('/api/catalog/categories', { data: { name: marker, code: `PJ-${Date.now()}` } });
    expect(categoryResponse.status()).toBe(201);
    categoryId = (await categoryResponse.json()).category.id;

    for (const [index, prices] of [[120, 80], [300, 200]].entries()) {
      const response = await pageA.request.post('/api/catalog/services', {
        data: { code: `PJ-${Date.now()}-${index}`, name: `${marker} serviço ${index + 1}`, billingUnit: 'hora', periodicity: 'one_time', defaultTermDays: 30, referencePrice: prices[0], minimumPrice: prices[1], categoryId }
      });
      expect(response.status()).toBe(201);
      serviceIds.push((await response.json()).service.id);
    }

    const customerResponse = await pageA.request.post('/api/crm/customers', {
      data: { legalName: marker, tradeName: marker, taxId: `PJ${Date.now()}`, contactName: 'Contato E2E', email: 'e2e.projeto@example.invalid', status: 'active' }
    });
    expect(customerResponse.status()).toBe(201);
    customerId = (await customerResponse.json()).customer.id;

    const contractResponse = await pageA.request.post('/api/contracts', {
      data: {
        customerId, contractNumber: `PJ-${Date.now()}`, startDate: '2026-01-01', status: 'active',
        items: [{ serviceId: serviceIds[0], quantity: 1, discountAmount: 0 }, { serviceId: serviceIds[1], quantity: 2, discountAmount: 0 }]
      }
    });
    expect(contractResponse.status()).toBe(201);
    contractId = (await contractResponse.json()).contract.id;

    const teamResponse = await pageA.request.post('/api/teams', { data: { name: marker, description: 'Equipe de validação real.' } });
    expect(teamResponse.status()).toBe(201);
    teamId = (await teamResponse.json()).team.id;
    const session = await (await pageA.request.get('/api/auth/session')).json();
    expect((await pageA.request.post(`/api/teams/${teamId}/members`, { data: { userId: session.user.id } })).status()).toBe(201);

    const createResponse = await pageA.request.post('/api/projects', {
      data: { clientId: customerId, contractId, teamId, name: marker, description: 'Projeto E2E persistido.', responsibleUserId: session.user.id, status: 'planned', startDate: '2026-01-01', dueDate: '2026-12-31' }
    });
    expect(createResponse.status()).toBe(201);
    const created = (await createResponse.json()).project;
    projectId = created.id;
    expect(created.organization_id).toBe(orgA.id);
    expect(created.client_id).toBe(customerId);
    expect(created.contract_id).toBe(contractId);
    expect(created.progress).toBe(0);

    const taskResponse = await pageA.request.post(`/api/projects/${projectId}/tasks`, {
      data: { title: `${marker} tarefa`, description: 'Tarefa E2E.', responsibleUserId: created.responsible_user_id, dueDate: '2026-02-15', priority: 'high', status: 'todo' }
    });
    expect(taskResponse.status()).toBe(201);
    const taskId = (await taskResponse.json()).task.id;

    const initial = await pageA.request.get(`/api/projects/${projectId}`);
    expect(initial.status()).toBe(200);
    expect((await initial.json()).project.progress).toBe(0);

    const taskEdit = await pageA.request.patch(`/api/projects/tasks/${taskId}`, { data: { status: 'done' } });
    expect(taskEdit.status()).toBe(200);
    expect((await taskEdit.json()).task.status).toBe('done');

    const persisted = await pageA.request.get(`/api/projects/${projectId}`);
    expect(persisted.status()).toBe(200);
    const persistedBody = await persisted.json();
    expect(persistedBody.project.progress).toBe(100);
    expect(persistedBody.project.completed_task_count).toBe(1);
    expect(persistedBody.tasks[0].status).toBe('done');

    const projectEdit = await pageA.request.patch(`/api/projects/${projectId}`, { data: { name: `${marker} editado`, status: 'in_progress' } });
    expect(projectEdit.status()).toBe(200);
    expect((await projectEdit.json()).project.name).toBe(`${marker} editado`);
    expect((await (await pageA.request.get(`/api/projects/${projectId}`)).json()).project.status).toBe('in_progress');

    expect((await pageB.request.post('/api/projects', { data: { clientId: customerId, contractId, name: 'Projeto negado', responsibleUserId: created.responsible_user_id } })).status()).toBe(403);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);
    expect([403, 404]).toContain((await pageB.request.get(`/api/projects/${projectId}`)).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/projects/${projectId}`, { data: { name: 'Tentativa cross' } })).status());
    expect([403, 404]).toContain((await pageB.request.post(`/api/projects/${projectId}/archive`)).status());

    expect((await pageA.request.post(`/api/projects/${projectId}/archive`)).status()).toBe(200);
    expect((await pageA.request.get(`/api/projects/${projectId}`)).status()).toBe(404);
  } finally {
    if (projectId) await pageA.request.post(`/api/projects/${projectId}/archive`).catch(() => {});
    if (teamId) await pageA.request.patch(`/api/teams/${teamId}`, { data: { status: 'archived' } }).catch(() => {});
    if (contractId) await pageA.request.post(`/api/contracts/${contractId}/archive`).catch(() => {});
    for (const serviceId of serviceIds) await pageA.request.post(`/api/catalog/services/${serviceId}/archive`).catch(() => {});
    if (categoryId) await pageA.request.post(`/api/catalog/categories/${categoryId}/archive`).catch(() => {});
    if (customerId) await pageA.request.post(`/api/crm/customers/${customerId}/archive`).catch(() => {});
    await contextA.close();
    await contextB.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^(Dashboard|Minha conta)$/ })).toBeVisible();
}
