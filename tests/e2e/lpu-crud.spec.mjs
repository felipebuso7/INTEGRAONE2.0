import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('LPU real: CRUD, duplicidade, permissão e isolamento bilateral', async ({ browser }) => {
  test.setTimeout(90000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let categoryId;
  let serviceId;

  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);

    const orgsA = (await (await pageA.request.get('/api/organizations')).json()).organizations;
    const orgsB = (await (await pageB.request.get('/api/organizations')).json()).organizations;
    const orgA = orgsA[0];
    const orgB = orgsB.find((organization) => organization.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect(orgB.id).not.toBe(orgA.id);
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);

    const marker = `E2E LPU ${Date.now()}`;
    const code = `E2E-${Date.now()}`;
    const categoryResponse = await pageA.request.post('/api/catalog/categories', {
      data: { name: marker, code: code.slice(0, 20) }
    });
    expect(categoryResponse.status()).toBe(201);
    categoryId = (await categoryResponse.json()).category.id;

    const createResponse = await pageA.request.post('/api/catalog/services', {
      data: {
        code,
        name: marker,
        description: 'Registro temporário de validação real.',
        billingUnit: 'hora',
        periodicity: 'one_time',
        defaultTermDays: 30,
        referencePrice: 150,
        minimumPrice: 100,
        categoryId
      }
    });
    expect(createResponse.status()).toBe(201);
    const created = (await createResponse.json()).service;
    serviceId = created.id;
    expect(created.organization_id).toBe(orgA.id);

    const duplicate = await pageA.request.post('/api/catalog/services', {
      data: { code, name: `${marker} duplicado`, billingUnit: 'hora', periodicity: 'one_time', referencePrice: 150, minimumPrice: 100 }
    });
    expect(duplicate.status()).toBe(409);

    const search = await pageA.request.get(`/api/catalog/services?search=${encodeURIComponent(code)}`);
    expect(search.status()).toBe(200);
    expect((await search.json()).services.some((service) => service.id === serviceId)).toBe(true);

    const edit = await pageA.request.patch(`/api/catalog/services/${serviceId}`, {
      data: { name: `${marker} editado`, referencePrice: 175, minimumPrice: 110 }
    });
    expect(edit.status()).toBe(200);
    expect((await edit.json()).service.name).toBe(`${marker} editado`);

    const history = await pageA.request.get(`/api/catalog/services/${serviceId}/history`);
    expect(history.status()).toBe(200);
    expect((await history.json()).history.length).toBeGreaterThan(0);

    expect((await pageB.request.get('/api/catalog/services')).status()).toBe(200);
    expect([403, 404]).toContain((await pageB.request.get(`/api/catalog/services/${serviceId}`)).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/catalog/services/${serviceId}`, { data: { name: 'Tentativa cruzada' } })).status());
    expect([403, 404]).toContain((await pageB.request.post(`/api/catalog/services/${serviceId}/archive`)).status());
    expect([403, 404]).toContain((await pageB.request.post('/api/catalog/services', { data: { code: `B-${Date.now()}`, name: 'Sem permissão', billingUnit: 'hora', periodicity: 'one_time', referencePrice: 10, minimumPrice: 10 } })).status());

    const archive = await pageA.request.post(`/api/catalog/services/${serviceId}/archive`);
    expect(archive.status()).toBe(200);
    expect((await pageA.request.get(`/api/catalog/services/${serviceId}`)).status()).toBe(404);
  } finally {
    if (serviceId) await pageA.request.post(`/api/catalog/services/${serviceId}/archive`).catch(() => {});
    if (categoryId) await pageA.request.post(`/api/catalog/categories/${categoryId}/archive`).catch(() => {});
    await contextA.close();
    await contextB.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('#app')).toBeVisible();
}
