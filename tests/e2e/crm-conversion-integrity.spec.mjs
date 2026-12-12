import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_A_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('CRM: conversão de lead em cliente mantém integridade e continuidade contratual', async ({ browser }) => {
  test.setTimeout(150_000);
  if (missing.length) throw new Error(`Credenciais E2E ausentes: ${missing.join(', ')}`);
  const context = await browser.newContext();
  const page = await context.newPage();
  const createdLeads = [];
  let customerId;
  let contractId;
  const marker = `QA Conversão ${Date.now()}`;

  try {
    await login(page, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    const organizations = (await (await page.request.get(`${process.env.E2E_BASE_URL || 'http://localhost:3000'}/api/organizations`, { timeout: 15_000 })).json()).organizations || [];
    expect(organizations[0]?.id).toBeTruthy();
    expect((await page.request.post('/api/organizations/active', { data: { organizationId: organizations[0].id } })).status()).toBe(200);

    const leadResponse = await page.request.post('/api/crm/leads', {
      data: {
        companyName: marker,
        contactName: 'Contato de conversão',
        email: `${Date.now()}@example.invalid`,
        phone: '11999999999',
        serviceInterest: 'Consultoria de teste',
        estimatedValue: 'R$ 30.000,00',
        source: 'event',
        stage: 'proposal',
        notes: 'Registro temporário para teste de integridade.'
      }
    });
    expect(leadResponse.status()).toBe(201);
    const lead = (await leadResponse.json()).lead;
    createdLeads.push(lead.id);
    expect(lead.organization_id).toBe(organizations[0].id);

    const listedBeforeUi = (await (await page.request.get(`${process.env.E2E_BASE_URL || 'http://localhost:3000'}/api/crm/leads?search=${encodeURIComponent(marker)}`, { timeout: 15_000 })).json()).leads || [];
    expect(listedBeforeUi.some((item) => item.id === lead.id)).toBe(true);
    await page.reload();
    await openLeads(page);
    await dismissOnboarding(page);
    await expect(page.locator('#io-lead-page-label')).not.toContainText('Carregando', { timeout: 15_000 });
    await page.locator('#io-lead-search').fill(marker);
    await expect(page.locator('#io-lead-results')).toContainText(marker);
    await page.locator(`[data-convert="${lead.id}"]`).click();
    const dialog = page.locator('#io-lead-conversion');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('[name="legalName"]')).toHaveValue(marker);
    await expect(dialog.locator('[name="contactName"]')).toHaveValue('Contato de conversão');
    await dialog.locator('[name="legalName"]').fill(`${marker} Cliente`);
    const conversionResponsePromise = page.waitForResponse((response) => response.url().includes(`/api/crm/leads/${lead.id}/convert`) && response.request().method() === 'POST');
    await dialog.locator('[data-conversion-submit]').click();
    const conversionResponse = await conversionResponsePromise;
    expect(conversionResponse.status()).toBe(201);
    expect((await conversionResponse.json()).lead.id).toBe(lead.id);

    const convertedLead = await getLead(page, lead.id);
    expect(convertedLead.conversion_status).toBe('converted');
    expect(convertedLead.converted_by).toBeTruthy();
    expect(convertedLead.converted_at).toBeTruthy();
    const customers = (await (await page.request.get('/api/crm/customers')).json()).customers || [];
    const customer = customers.find((item) => item.source_lead_id === lead.id);
    expect(customer).toBeTruthy();
    customerId = customer.id;
    expect(customer.organization_id).toBe(organizations[0].id);
    expect(customer.legal_name).toBe(`${marker} Cliente`);
    expect(customer.source_lead_id).toBe(lead.id);
    expect(customer.converted_by).toBeTruthy();
    expect(customer.converted_at).toBeTruthy();

    await page.reload();
    expect((await getLead(page, lead.id)).conversion_status).toBe('converted');
    expect((await (await page.request.get(`/api/crm/customers/${customerId}`)).json()).customer.source_lead_id).toBe(lead.id);

    const duplicateConversion = await page.request.post(`/api/crm/leads/${lead.id}/convert`, {
      data: { legalName: `${marker} Cliente`, contactName: 'Contato de conversão', status: 'active' }
    });
    expect([409, 400]).toContain(duplicateConversion.status());

    const services = (await (await page.request.get('/api/catalog/services?status=active')).json()).services || [];
    expect(services[0]?.id).toBeTruthy();
    const contractResponse = await page.request.post('/api/contracts', {
      data: {
        customerId,
        contractNumber: `QA-CONV-${Date.now()}`,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        status: 'draft',
        notes: 'Contrato vinculado ao cliente convertido.',
        items: [{ serviceId: services[0].id, quantity: 1, discountAmount: 0 }]
      }
    });
    expect(contractResponse.status()).toBe(201);
    contractId = (await contractResponse.json()).contract.id;
    const contractDetail = await page.request.get(`/api/contracts/${contractId}`);
    expect(contractDetail.status()).toBe(200);
    const contract = await contractDetail.json();
    expect(contract.contract.customer_id).toBe(customerId);
    expect(contract.items).toHaveLength(1);

    const existingCustomerLeadResponse = await page.request.post('/api/crm/leads', { data: { companyName: `${marker} cliente já existente`, contactName: 'Outro contato' } });
    expect(existingCustomerLeadResponse.status()).toBe(201);
    const existingCustomerLead = (await existingCustomerLeadResponse.json()).lead;
    createdLeads.push(existingCustomerLead.id);
    const existingCustomerConversion = await page.request.post(`/api/crm/leads/${existingCustomerLead.id}/convert`, { data: { legalName: `${marker} Cliente`, contactName: 'Outro contato', status: 'active' } });
    expect(existingCustomerConversion.status()).toBe(409);
    expect((await getLead(page, existingCustomerLead.id)).conversion_status).toBe('open');

    const incompleteLeadResponse = await page.request.post('/api/crm/leads', { data: { companyName: `${marker} incompleto`, contactName: 'Contato' } });
    expect(incompleteLeadResponse.status()).toBe(201);
    const incompleteLead = (await incompleteLeadResponse.json()).lead;
    createdLeads.push(incompleteLead.id);
    const incompleteConversion = await page.request.post(`/api/crm/leads/${incompleteLead.id}/convert`, { data: {} });
    expect(incompleteConversion.status()).toBe(400);
    expect((await getLead(page, incompleteLead.id)).conversion_status).toBe('open');

    const concurrentLeadResponse = await page.request.post('/api/crm/leads', { data: { companyName: `${marker} concorrente`, contactName: 'Contato' } });
    expect(concurrentLeadResponse.status()).toBe(201);
    const concurrentLead = (await concurrentLeadResponse.json()).lead;
    createdLeads.push(concurrentLead.id);
    const conversions = await Promise.all([1, 2].map(() => page.request.post(`/api/crm/leads/${concurrentLead.id}/convert`, { data: { legalName: `${marker} Concorrente Cliente`, contactName: 'Contato', status: 'active' } })));
    expect(conversions.map((response) => response.status()).sort()).toEqual([201, 409]);

    const crossTenant = await browser.newContext();
    const other = await crossTenant.newPage();
    try {
      if (!process.env.E2E_USER_B_EMAIL || !process.env.E2E_USER_B_PASSWORD) {
        test.info().annotations.push({ type: 'blocked', description: 'Identidade independente do segundo tenant não configurada.' });
      } else {
        await login(other, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
        const otherOrganizations = (await (await other.request.get('/api/organizations')).json()).organizations || [];
        const otherOrg = otherOrganizations.find((item) => item.id !== organizations[0].id);
        if (!otherOrg) {
          test.info().annotations.push({ type: 'blocked', description: 'Usuário B não possui organização independente.' });
        } else {
          expect((await other.request.post('/api/organizations/active', { data: { organizationId: otherOrg.id } })).status()).toBe(200);
          expect([403, 404]).toContain((await other.request.get(`/api/crm/customers/${customerId}`)).status());
          expect([403, 404]).toContain((await other.request.post(`/api/crm/leads/${lead.id}/convert`, { data: { legalName: 'Acesso cruzado', status: 'active' } })).status());
        }
      }
    } finally { await crossTenant.close(); }
  } finally {
    if (contractId) await page.request.post(`/api/contracts/${contractId}/archive`).catch(() => {});
    if (customerId) await page.request.post(`/api/crm/customers/${customerId}/archive`).catch(() => {});
    for (const id of createdLeads) await page.request.post(`/api/crm/leads/${id}/archive`, { data: { reason: 'QA', justification: 'Limpeza do teste automatizado.' } }).catch(() => {});
    await context.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#auth input[type="email"], #io-login-email').first().fill(email);
  await page.locator('#auth input[type="password"], #io-login-password').first().fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
}

async function openLeads(page) {
  const leads = page.locator('nav button[data-section="leads"]');
  await expect(page.locator('body[data-shell-state="ready"]')).toHaveCount(1, { timeout: 90_000 });
  await expect(leads).toBeVisible({ timeout: 30_000 });
  await leads.click();
}

async function dismissOnboarding(page) {
  const welcome = page.locator('#io-welcome');
  if (await welcome.isVisible().catch(() => false)) await welcome.locator('[data-dismiss]').click({ force: true }).catch(() => {});
}

async function getLead(page, id) {
  const response = await page.request.get(`/api/crm/leads/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()).lead;
}
