import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

// The shared Windows runner can remove Playwright network artifacts while
// closing API request contexts. Keep this suite focused on the product flow;
// screenshots remain available on failure without forcing trace serialization.
test.use({ trace: 'off', video: 'off' });

test('normas e implantação reais: hierarquia, cópia versionada, progresso e isolamento', async ({ browser }) => {
  test.setTimeout(180000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let standardId;
  let customerId;
  let projectId;
  let implementationId;

  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    const session = await (await pageA.request.get('/api/auth/session')).json();
    const orgsA = (await (await pageA.request.get('/api/organizations')).json()).organizations;
    const orgsB = (await (await pageB.request.get('/api/organizations')).json()).organizations;
    const orgA = orgsA[0];
    const orgB = orgsB.find((organization) => organization.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    // Tenant B não pode ativar o Tenant A. A validação bilateral só continua
    // depois que B seleciona uma organização à qual realmente pertence.
    expect([403, 404]).toContain((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status());

    const marker = `E2E NORMA ${Date.now()}`;
    const customerResponse = await pageA.request.post('/api/crm/customers', { data: { legalName: marker, tradeName: marker, taxId: `NM${Date.now()}`, contactName: 'Contato E2E', email: 'e2e.norma@example.invalid', status: 'active' } });
    expect(customerResponse.status()).toBe(201);
    customerId = (await customerResponse.json()).customer.id;

    const projectResponse = await pageA.request.post('/api/projects', { data: { clientId: customerId, name: `${marker} projeto`, description: 'Projeto para validação de implantação.', responsibleUserId: session.user.id, status: 'planned', startDate: '2026-01-01', dueDate: '2026-12-31' } });
    expect(projectResponse.status()).toBe(201);
    projectId = (await projectResponse.json()).project.id;

    const standardResponse = await pageA.request.post('/api/standards', { data: { code: `NM-${Date.now()}`, name: marker, description: 'Template temporário de validação real.' } });
    expect(standardResponse.status()).toBe(201);
    standardId = (await standardResponse.json()).standard.id;

    const modelResponse = await pageA.request.get(`/api/standards/${standardId}`);
    expect(modelResponse.status()).toBe(200);
    const model = (await modelResponse.json()).standard;
    expect(model.phases.map((phase) => phase.name)).toEqual(['Kickoff', 'Planejamento', 'Implantação', 'Kit Auditoria', 'Auditoria']);
    const phaseId = model.phases[0].id;
    const clauseResponse = await pageA.request.post(`/api/standards/${standardId}/clauses/${phaseId}`, { data: { title: `${marker} cláusula`, code: 'C-01', sortOrder: 1 } });
    expect(clauseResponse.status()).toBe(201);
    const clauseId = (await clauseResponse.json()).node.id;
    const requirementResponse = await pageA.request.post(`/api/standards/${standardId}/requirements/${clauseId}`, { data: { title: `${marker} requisito`, code: 'R-01', sortOrder: 1 } });
    expect(requirementResponse.status()).toBe(201);
    const requirementId = (await requirementResponse.json()).node.id;
    const itemResponse = await pageA.request.post(`/api/standards/${standardId}/items/${requirementId}`, { data: { title: `${marker} item`, code: 'I-01', sortOrder: 1, responseType: 'text_long', isRequired: true } });
    expect(itemResponse.status()).toBe(201);
    const itemId = (await itemResponse.json()).node.id;
    const taskResponse = await pageA.request.post(`/api/standards/${standardId}/tasks/${itemId}`, { data: { title: `${marker} tarefa padrão`, sortOrder: 1, defaultDeadlineDays: 15 } });
    expect(taskResponse.status()).toBe(201);
    const documentResponse = await pageA.request.post(`/api/standards/${standardId}/documents/${itemId}`, { data: { title: `${marker} documento esperado`, sortOrder: 1, defaultDeadlineDays: 10 } });
    expect(documentResponse.status()).toBe(201);

    const hierarchy = await pageA.request.get(`/api/standards/${standardId}`);
    expect(hierarchy.status()).toBe(200);
    const standard = (await hierarchy.json()).standard;
    expect(standard.phases[0].clauses[0].requirements[0].items[0].tasks).toHaveLength(1);
    expect(standard.phases[0].clauses[0].requirements[0].items[0].documents).toHaveLength(1);

    const reorder = await pageA.request.patch(`/api/standards/nodes/phases/${phaseId}`, { data: { sortOrder: 2 } });
    expect(reorder.status()).toBe(200);
    const reorderedModel = (await (await pageA.request.get(`/api/standards/${standardId}`)).json()).standard;
    expect(reorderedModel.phases.find((phase) => phase.id === phaseId).sort_order).toBe(2);

    const implementationResponse = await pageA.request.post('/api/implementations', { data: { customerId, projectId, standardId, name: `${marker} implantação`, responsibleUserId: session.user.id, startDate: '2026-01-01', dueDate: '2026-12-31' } });
    expect(implementationResponse.status()).toBe(201);
    const implementation = (await implementationResponse.json()).implementation;
    implementationId = implementation.id;
    expect(implementation.organization_id).toBe(orgA.id);
    expect(implementation.source_standard_id).toBe(standardId);
    expect(implementation.source_standard_version).toBeGreaterThanOrEqual(1);

    const detail = await pageA.request.get(`/api/implementations/${implementationId}`);
    expect(detail.status()).toBe(200);
    const detailBody = await detail.json();
    expect(detailBody.implementation.customer_id).toBe(customerId);
    expect(detailBody.implementation.project_id).toBe(projectId);
    expect(detailBody.tasks).toHaveLength(1);
    expect(detailBody.documents).toHaveLength(1);
    expect(detailBody.implementation.progress).toBe(0);
    const instanceItemTitle = detailBody.items[0].title;
    const modelEdit = await pageA.request.patch(`/api/standards/nodes/items/${itemId}`, { data: { title: `${marker} item modelo editado` } });
    expect(modelEdit.status()).toBe(200);
    const modelAfterEdit = await pageA.request.get(`/api/standards/${standardId}`);
    expect(modelAfterEdit.status()).toBe(200);
    const editedModel = (await modelAfterEdit.json()).standard;
    const editedItem = editedModel.phases.flatMap((phase) => phase.clauses || []).flatMap((clause) => clause.requirements || []).flatMap((requirement) => requirement.items || []).find((item) => item.id === itemId);
    expect(editedItem?.title).toBe(`${marker} item modelo editado`);
    const instanceAfterModelEdit = await pageA.request.get(`/api/implementations/${implementationId}`);
    expect(instanceAfterModelEdit.status()).toBe(200);
    expect((await instanceAfterModelEdit.json()).items[0].title).toBe(instanceItemTitle);

    const taskId = detailBody.tasks[0].id;
    const documentId = detailBody.documents[0].id;
    const response = await pageA.request.post(`/api/implementations/${implementationId}/items/${detailBody.items[0].id}/response`, { data: { status: 'submitted', response: { answer: `${marker} resposta do cliente` } } });
    expect(response.status()).toBe(200);
    const firstUpload = await pageA.request.post(`/api/implementations/${implementationId}/documents/${documentId}/versions`, { data: { fileName: 'manual-iso-v1.txt', contentType: 'text/plain', fileContentBase64: Buffer.from(`${marker} evidência versão 1`).toString('base64') } });
    expect(firstUpload.status()).toBe(201);
    const rejected = await pageA.request.post(`/api/implementations/${implementationId}/documents/${documentId}/review`, { data: { status: 'needs_correction', comment: 'Inclua a assinatura da direção.' } });
    expect(rejected.status()).toBe(200);
    const documentHistory = await pageA.request.get(`/api/implementations/${implementationId}/documents/${documentId}/history`);
    expect(documentHistory.status()).toBe(200);
    expect((await documentHistory.json()).history.length).toBeGreaterThanOrEqual(2);
    const secondUpload = await pageA.request.post(`/api/implementations/${implementationId}/documents/${documentId}/versions`, { data: { fileName: 'manual-iso-v2.txt', contentType: 'text/plain', fileContentBase64: Buffer.from(`${marker} evidência corrigida`).toString('base64') } });
    expect(secondUpload.status()).toBe(201);
    const approved = await pageA.request.post(`/api/implementations/${implementationId}/documents/${documentId}/review`, { data: { status: 'approved', comment: 'Documento conferido.' } });
    expect(approved.status()).toBe(200);
    const approvedDownload = await pageA.request.get(`/api/implementations/${implementationId}/documents/${documentId}/download`);
    expect(approvedDownload.status()).toBe(200);
    expect((await approvedDownload.json()).version).toBe(2);
    const taskEdit = await pageA.request.patch(`/api/implementations/${implementationId}/tasks/${taskId}`, { data: { status: 'done' } });
    expect(taskEdit.status()).toBe(200);
    expect((await taskEdit.json()).task.status).toBe('done');
    const persisted = await pageA.request.get(`/api/implementations/${implementationId}`);
    expect(persisted.status()).toBe(200);
    expect((await persisted.json()).implementation.progress).toBe(100);

    const implementationEdit = await pageA.request.patch(`/api/implementations/${implementationId}`, { data: { name: `${marker} implantação editada`, status: 'in_progress' } });
    expect(implementationEdit.status()).toBe(200);
    expect((await implementationEdit.json()).implementation.status).toBe('in_progress');
    expect((await (await pageA.request.get(`/api/implementations/${implementationId}`)).json()).implementation.name).toBe(`${marker} implantação editada`);

    expect((await pageB.request.post('/api/standards', { data: { code: `B-${Date.now()}`, name: 'Norma sem permissão' } })).status()).toBe(403);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);
    expect([403, 404]).toContain((await pageB.request.get(`/api/standards/${standardId}`)).status());
    expect([403, 404]).toContain((await pageB.request.get(`/api/implementations/${implementationId}`)).status());
    expect([403, 404]).toContain((await pageB.request.get(`/api/implementations/${implementationId}/documents/${documentId}/download`)).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/implementations/${implementationId}`, { data: { name: 'Tentativa cross' } })).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/implementations/${implementationId}/tasks/${taskId}`, { data: { status: 'todo' } })).status());

    const archive = await pageA.request.post(`/api/standards/${standardId}/archive`);
    expect(archive.status()).toBe(200);
    expect((await pageA.request.get(`/api/standards/${standardId}`)).status()).toBe(404);
    expect((await pageA.request.get(`/api/implementations/${implementationId}`)).status()).toBe(200);
  } finally {
    // A implantação não possui exclusão física nem status archived; cancelamento mantém o histórico e os dados.
    if (implementationId) await pageA.request.patch(`/api/implementations/${implementationId}`, { data: { status: 'cancelled' } }).catch(() => {});
    if (projectId) await pageA.request.post(`/api/projects/${projectId}/archive`).catch(() => {});
    if (standardId) await pageA.request.post(`/api/standards/${standardId}/archive`).catch(() => {});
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
  await expect(page.locator('body')).toHaveAttribute('data-app-state', 'ready', { timeout: 45000 });
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('nav[data-shell-state="ready"]')).toBeVisible({ timeout: 45000 });
  if (!/\/dashboard$/.test(page.url())) await page.goto('/dashboard');
}
