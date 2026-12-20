import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);
const source = await readFile(new URL('../../README.md', import.meta.url));
const secondSource = await readFile(new URL('../../package.json', import.meta.url));

test('GED real: upload, versão, aprovação, download assinado e isolamento', async ({ browser, request }) => {
  test.setTimeout(120000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let documentId;
  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    const orgA = (await (await pageA.request.get('/api/organizations')).json()).organizations?.[0];
    const orgB = ((await (await pageB.request.get('/api/organizations')).json()).organizations || []).find((item) => item.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);
    const [customers, contracts, projects, standards] = await Promise.all([
      json(pageA, '/api/crm/customers'), json(pageA, '/api/contracts'), json(pageA, '/api/projects'), json(pageA, '/api/standards')
    ]);
    const customer = customers.customers?.[0];
    const contract = contracts.contracts?.find((item) => !customer || item.customer_id === customer.id);
    const project = projects.projects?.[0];
    const standard = standards.standards?.[0];
    expect(customer?.id).toBeTruthy();
    expect(contract?.id).toBeTruthy();
    expect(project?.id).toBeTruthy();
    const projectDetail = await json(pageA, `/api/projects/${project.id}`);
    const task = projectDetail.tasks?.[0];
    const encoded = source.toString('base64');
    const create = await pageA.request.post('/api/documents', { data: {
      title: `E2E GED ${Date.now()}`, classification: 'E2E validação documental', fileName: 'README.md', contentType: 'text/markdown', contentBase64: encoded,
      customerId: customer.id, contractId: contract.id, projectId: project.id, ...(standard ? { standardId: standard.id } : {}), ...(task ? { projectTaskId: task.id } : {})
    } });
    expect(create.status()).toBe(201);
    const created = (await create.json()).document;
    documentId = created.id;
    expect(created.current_version).toBe(1);
    expect(created.versions).toHaveLength(1);
    const detail = await pageA.request.get(`/api/documents/${documentId}`);
    expect(detail.status()).toBe(200);
    expect((await detail.json()).document.customer_id).toBe(customer.id);
    const download = await pageA.request.get(`/api/documents/${documentId}/download`);
    expect(download.status()).toBe(200);
    const downloadBody = await download.json();
    expect(downloadBody.expiresIn).toBe(300);
    expect(downloadBody.url).toContain('integralone-documents');
    expect((await request.get(downloadBody.url)).status()).toBe(200);
    const nextVersion = await pageA.request.post(`/api/documents/${documentId}/versions`, { data: { fileName: 'package.json', contentType: 'application/json', contentBase64: secondSource.toString('base64') } });
    expect(nextVersion.status()).toBe(201);
    expect((await nextVersion.json()).document.current_version).toBe(2);
    expect((await pageA.request.post(`/api/documents/${documentId}/approve`, { data: {} })).status()).toBe(200);
    await pageA.reload();
    expect((await (await pageA.request.get(`/api/documents/${documentId}`)).json()).document.current_version).toBe(2);
    expect((await pageA.request.post(`/api/documents/${documentId}/archive`, { data: {} })).status()).toBe(200);
    expect((await pageA.request.get(`/api/documents/${documentId}`)).status()).toBe(404);
    expect([403, 404]).toContain((await pageB.request.get(`/api/documents/${documentId}`)).status());
    expect([403, 404]).toContain((await pageB.request.get(`/api/documents/${documentId}/download`)).status());
  } finally { await contextA.close(); await contextB.close(); }
});

async function json(page, path) { const response = await page.request.get(path); expect(response.ok()).toBeTruthy(); return response.json(); }
async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('#app')).toBeVisible();
}
