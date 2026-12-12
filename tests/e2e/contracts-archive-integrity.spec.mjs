import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_A_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('contratos e arquivamento comercial: persistência, auditoria e escopo', async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const marker = `QA integridade ${Date.now()}`;
  const created = { leadId: null, customerId: null, categoryId: null, serviceIds: [], contractId: null };

  await login(page);
  await dismissOnboarding(page);
  const organizations = (await (await page.request.get('/api/organizations')).json()).organizations || [];
  const organization = organizations[0];
  expect(organization?.id).toBeTruthy();
  expect((await page.request.post('/api/organizations/active', { data: { organizationId: organization.id } })).status()).toBe(200);

  try {
    // Contrato: rejeitar vínculos inválidos antes de tocar no banco.
    const invalidCustomer = await page.request.post('/api/contracts', { data: { customerId: '00000000-0000-0000-0000-000000000000', contractNumber: `${marker} inválido`, startDate: '2026-01-01', items: [] } });
    expect(invalidCustomer.status()).toBe(400);
    const missingNumber = await page.request.post('/api/contracts', { data: { customerId: '00000000-0000-0000-0000-000000000000', startDate: '2026-01-01', items: [] } });
    expect(missingNumber.status()).toBe(400);

    const categoryResponse = await page.request.post('/api/catalog/categories', { data: { name: marker, code: `QA-${Date.now()}` } });
    expect(categoryResponse.status()).toBe(201);
    created.categoryId = (await categoryResponse.json()).category.id;
    for (const [index, price] of [100, 250].entries()) {
      const response = await page.request.post('/api/catalog/services', { data: { code: `QA-${Date.now()}-${index}`, name: `${marker} serviço ${index}`, description: 'Fixture temporária de integração.', billingUnit: 'hora', periodicity: 'one_time', defaultTermDays: 30, referencePrice: price, minimumPrice: price, categoryId: created.categoryId } });
      expect(response.status()).toBe(201);
      created.serviceIds.push((await response.json()).service.id);
    }
    const customerResponse = await page.request.post('/api/crm/customers', { data: { legalName: marker, tradeName: marker, taxId: `QA${Date.now()}`, contactName: 'Contato de integração', email: `${Date.now()}@example.invalid`, phone: '11999999999', status: 'active' } });
    expect(customerResponse.status()).toBe(201);
    created.customerId = (await customerResponse.json()).customer.id;

    const invalidDates = await page.request.post('/api/contracts', { data: { customerId: created.customerId, contractNumber: `${marker} datas`, startDate: '2026-12-31', endDate: '2026-01-01', items: [{ serviceId: created.serviceIds[0], quantity: 1, discountAmount: 0 }] } });
    expect(invalidDates.status()).toBe(400);
    const invalidService = await page.request.post('/api/contracts', { data: { customerId: created.customerId, contractNumber: `${marker} serviço`, startDate: '2026-01-01', items: [{ serviceId: '00000000-0000-0000-0000-000000000000', quantity: 1, discountAmount: 0 }] } });
    expect([400, 404]).toContain(invalidService.status());

    const contractResponse = await page.request.post('/api/contracts', { data: { customerId: created.customerId, contractNumber: `${marker} contrato`, startDate: '2026-01-01', endDate: '2026-12-31', status: 'draft', items: [{ serviceId: created.serviceIds[0], quantity: 2, discountAmount: 10 }, { serviceId: created.serviceIds[1], quantity: 3, discountAmount: 25 }] } });
    expect(contractResponse.status()).toBe(201);
    const contractBody = await contractResponse.json();
    created.contractId = contractBody.contract.id;
    expect(contractBody.contract.customer_id).toBe(created.customerId);
    expect(Number(contractBody.total_amount)).toBe(2 * (100 - 10) + 3 * (250 - 25));
    const contractDetail = await page.request.get(`/api/contracts/${created.contractId}`);
    expect(contractDetail.status()).toBe(200);
    expect((await contractDetail.json()).items).toHaveLength(2);
    const edit = await page.request.patch(`/api/contracts/${created.contractId}`, { data: { customerId: created.customerId, contractNumber: `${marker} contrato editado`, startDate: '2026-02-01', endDate: '2026-12-31', status: 'active', items: [{ serviceId: created.serviceIds[0], quantity: 4, discountAmount: 0 }, { serviceId: created.serviceIds[1], quantity: 1, discountAmount: 25 }] } });
    expect(edit.status()).toBe(200);
    expect(Number((await edit.json()).total_amount)).toBe(4 * 100 + 1 * (250 - 25));
    const persistedContract = await page.request.get(`/api/contracts/${created.contractId}`);
    expect((await persistedContract.json()).contract.customer_id).toBe(created.customerId);
    expect((await persistedContract.json()).history.length).toBeGreaterThanOrEqual(2);
    expect((await page.request.get(`/api/contracts/00000000-0000-0000-0000-000000000000`)).status()).toBe(404);

    // Arquivamento: o contrato da API exige justificativa e o navegador usa o diálogo do produto.
    const leadResponse = await page.request.post('/api/crm/leads', { data: { companyName: `${marker} lead`, contactName: 'Contato arquivamento', email: `${Date.now()}@example.invalid`, phone: '11999999999', source: 'event', stage: 'new', estimatedValue: 'R$ 1.500,50' } });
    expect(leadResponse.status()).toBe(201);
    created.leadId = (await leadResponse.json()).lead.id;
    expect((await page.request.post(`/api/crm/leads/${created.leadId}/archive`, { data: {} })).status()).toBe(400);
    const activeBefore = await page.request.get(`/api/crm/leads?status=active&search=${encodeURIComponent(`${marker} lead`)}`);
    expect((await activeBefore.json()).leads.some((lead) => lead.id === created.leadId)).toBe(true);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissOnboarding(page);
    await page.locator('nav button[data-section="leads"]').click();
    await dismissOnboarding(page);
    await expect(page.locator('#leads')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#io-lead-page-label')).not.toHaveText('Carregando…', { timeout: 10_000 });
    await page.locator('#io-lead-search').fill(`${marker} lead`);
    await expect(page.locator('#io-lead-results')).toContainText(`${marker} lead`);
    await page.locator(`#io-lead-results [data-archive="${created.leadId}"]`).click();
    await expect(page.locator('.io-archive-dialog')).toBeVisible();
    await page.locator('[data-archive-close]').first().click();
    expect((await page.request.get(`/api/crm/leads/${created.leadId}`)).status()).toBe(200);
    await page.locator(`#io-lead-results [data-archive="${created.leadId}"]`).click();
    await page.locator('#io-archive-reason').selectOption({ label: 'Sem retorno do contato' });
    await page.locator('#io-archive-justification').fill('Fixture arquivada para validar o histórico comercial.');
    const archiveResponsePromise = page.waitForResponse(response => response.url().includes(`/api/crm/leads/${created.leadId}/archive`) && response.request().method() === 'POST');
    await page.locator('[data-archive-submit]').click();
    const archiveResponse = await archiveResponsePromise;
    expect(archiveResponse.status()).toBe(200);
    await expect(page.locator('#io-lead-toast')).toContainText('Lead arquivado com sucesso.');
    await page.waitForTimeout(1_400);
    const archived = await page.request.get(`/api/crm/leads?status=archived&search=${encodeURIComponent(`${marker} lead`)}`);
    expect((await archived.json()).leads.some((lead) => lead.id === created.leadId)).toBe(true);
    expect((await page.request.get(`/api/crm/leads?status=active&search=${encodeURIComponent(`${marker} lead`)}`)).json()).resolves.toMatchObject({ leads: [] });
    const history = await page.request.get(`/api/crm/leads/${created.leadId}/archive-history`);
    expect(history.status()).toBe(200);
    expect((await history.json()).events[0]).toMatchObject({ event_type: 'archived', reason: 'Sem retorno do contato', justification: 'Fixture arquivada para validar o histórico comercial.' });

    await dismissOnboarding(page);
    await page.locator('nav button[data-section="leads"]').click();
    await expect(page.locator('#io-lead-page-label')).not.toHaveText('Carregando…', { timeout: 10_000 });
    await page.locator('#io-lead-status').selectOption('archived');
    await expect(page.locator('#io-lead-results')).toContainText(`${marker} lead`);
    await page.locator(`#io-lead-results [data-restore="${created.leadId}"]`).click();
    await page.locator('#io-archive-reason').selectOption({ label: 'Outro' });
    await page.locator('#io-archive-justification').fill('Restaurado para validar o retorno ao acompanhamento.');
    await page.locator('[data-archive-submit]').click();
    await expect(page.locator('#io-lead-toast')).toContainText('Lead restaurado com sucesso.');
    expect((await (await page.request.get(`/api/crm/leads?status=active&search=${encodeURIComponent(`${marker} lead`)}`)).json()).leads.some((lead) => lead.id === created.leadId)).toBe(true);
    const restoredHistory = await page.request.get(`/api/crm/leads/${created.leadId}/archive-history`);
    expect((await restoredHistory.json()).events.map((event) => event.event_type)).toEqual(expect.arrayContaining(['archived', 'restored']));
  } finally {
    if (created.contractId) await page.request.post(`/api/contracts/${created.contractId}/archive`).catch(() => {});
    if (created.leadId) await page.request.post(`/api/crm/leads/${created.leadId}/archive`, { data: { reason: 'Outro', justification: 'Limpeza da fixture de integração.' } }).catch(() => {});
    if (created.serviceIds.length) for (const id of created.serviceIds) await page.request.post(`/api/catalog/services/${id}/archive`).catch(() => {});
    if (created.categoryId) await page.request.post(`/api/catalog/categories/${created.categoryId}/archive`).catch(() => {});
    if (created.customerId) await page.request.post(`/api/crm/customers/${created.customerId}/archive`).catch(() => {});
  }
});

async function login(page) {
  await page.goto('/');
  await page.locator('#auth input').nth(0).fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#auth input').nth(1).fill(process.env.E2E_USER_A_PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 30_000 });
  const continueLater = page.getByRole('button', { name: 'Continuar depois', exact: true });
  if (await continueLater.isVisible().catch(() => false)) await continueLater.click({ force: true });
  const dismissWelcome = page.getByRole('button', { name: 'Dispensar orientação', exact: true });
  if (await dismissWelcome.isVisible().catch(() => false)) await dismissWelcome.click({ force: true });
  await expect(page.getByRole('heading', { name: 'Vamos começar', exact: false })).toBeHidden({ timeout: 5_000 }).catch(() => {});
}

async function dismissOnboarding(page) {
  const welcome = page.locator('#io-welcome');
  if (await welcome.count() && await welcome.isVisible().catch(() => false)) {
    const dismiss = welcome.locator('[data-dismiss]');
    if (await dismiss.count()) await dismiss.click({ force: true });
    const later = page.getByRole('button', { name: 'Continuar depois', exact: true });
    if (await later.isVisible().catch(() => false)) await later.click({ force: true });
  }
  const later = page.getByRole('button', { name: 'Continuar depois', exact: true });
  if (await later.isVisible().catch(() => false)) await later.click({ force: true });
}
