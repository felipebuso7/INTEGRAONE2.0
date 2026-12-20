import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('contratos reais: CRUD, cálculo, permissão e isolamento', async ({ browser }) => {
  test.setTimeout(120000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let customerId;
  let categoryId;
  const serviceIds = [];
  let contractId;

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
    // O usuário B permanece no tenant independente dele; não deve ser associado ao tenant A.

    const marker = `E2E CONTRATO ${Date.now()}`;
    const categoryResponse = await pageA.request.post('/api/catalog/categories', {
      data: { name: marker, code: `CT-${Date.now()}` }
    });
    expect(categoryResponse.status()).toBe(201);
    categoryId = (await categoryResponse.json()).category.id;

    for (const [index, prices] of [[100, 70], [250, 180]].entries()) {
      const response = await pageA.request.post('/api/catalog/services', {
        data: {
          code: `CT-${Date.now()}-${index}`,
          name: `${marker} serviço ${index + 1}`,
          description: 'Registro temporário de validação real.',
          billingUnit: 'hora', periodicity: 'one_time', defaultTermDays: 30,
          referencePrice: prices[0], minimumPrice: prices[1], categoryId
        }
      });
      expect(response.status()).toBe(201);
      serviceIds.push((await response.json()).service.id);
    }

    const customerResponse = await pageA.request.post('/api/crm/customers', {
      data: {
        legalName: marker, tradeName: marker, taxId: `CT${Date.now()}`,
        contactName: 'Contato E2E', email: 'e2e.contrato@example.invalid',
        phone: '11999999999', status: 'active', notes: 'Registro temporário de validação real.'
      }
    });
    expect(customerResponse.status()).toBe(201);
    const customer = (await customerResponse.json()).customer;
    customerId = customer.id;
    expect(customer.organization_id).toBe(orgA.id);

    const createResponse = await pageA.request.post('/api/contracts', {
      data: {
        customerId, contractNumber: `CT-${Date.now()}`, startDate: '2026-01-01', endDate: '2026-12-31',
        status: 'draft', notes: 'Contrato E2E persistido.',
        items: [
          { serviceId: serviceIds[0], quantity: 2, discountAmount: 10 },
          { serviceId: serviceIds[1], quantity: 3, discountAmount: 25 }
        ]
      }
    });
    expect(createResponse.status()).toBe(201);
    const created = await createResponse.json();
    contractId = created.contract.id;
    expect(created.contract.organization_id).toBe(orgA.id);
    expect(Number(created.total_amount)).toBe(2 * 90 + 3 * 225);

    const list = await pageA.request.get('/api/contracts');
    expect(list.status()).toBe(200);
    expect((await list.json()).contracts.some((contract) => contract.id === contractId)).toBe(true);

    const detail = await pageA.request.get(`/api/contracts/${contractId}`);
    expect(detail.status()).toBe(200);
    expect((await detail.json()).items).toHaveLength(2);

    const edit = await pageA.request.patch(`/api/contracts/${contractId}`, {
      data: {
        customerId, contractNumber: `CT-EDIT-${Date.now()}`, startDate: '2026-02-01', endDate: '2026-12-31',
        status: 'active', notes: 'Contrato E2E editado.',
        items: [
          { serviceId: serviceIds[0], quantity: 4, discountAmount: 0 },
          { serviceId: serviceIds[1], quantity: 1, discountAmount: 25 }
        ]
      }
    });
    expect(edit.status()).toBe(200);
    expect(Number((await edit.json()).total_amount)).toBe(4 * 100 + 1 * 225);

    const persisted = await pageA.request.get(`/api/contracts/${contractId}`);
    expect(persisted.status()).toBe(200);
    const persistedBody = await persisted.json();
    expect(persistedBody.contract.status).toBe('active');
    expect(persistedBody.items).toHaveLength(2);
    expect(persistedBody.history.length).toBeGreaterThanOrEqual(2);

    // O usuário B não pode administrar contratos do tenant A nem usar o cliente de A.
    expect((await pageB.request.post('/api/contracts', {
      data: { customerId, contractNumber: `CT-DENIED-${Date.now()}`, startDate: '2026-01-01', items: [{ serviceId: serviceIds[0], quantity: 1 }] }
    })).status()).toBe(403);

    // Em uma organização distinta, a mesma identidade não deve acessar o contrato de A.
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);
    expect([403, 404]).toContain((await pageB.request.get(`/api/contracts/${contractId}`)).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/contracts/${contractId}`, {
      data: { customerId, contractNumber: 'TENTATIVA-CROSS', startDate: '2026-01-01', items: [{ serviceId: serviceIds[0], quantity: 1 }] }
    })).status());
    expect([403, 404]).toContain((await pageB.request.post(`/api/contracts/${contractId}/archive`)).status());

    expect((await pageA.request.post(`/api/contracts/${contractId}/archive`)).status()).toBe(200);
    expect((await pageA.request.get(`/api/contracts/${contractId}`)).status()).toBe(404);
  } finally {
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
  await expect(page.locator('#app')).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
}
