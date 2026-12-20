import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('CRM real: lead, atividade, follow-up, cliente, contato e contrato', async ({ browser }) => {
  test.setTimeout(120000);
  if (missing.length) throw new Error(`Credenciais E2E ausentes: ${missing.join(', ')}`);

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let leadId;
  let customerId;
  let contactId;
  let contractId;

  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);

    const orgA = (await (await pageA.request.get('/api/organizations')).json()).organizations?.[0];
    const orgsB = (await (await pageB.request.get('/api/organizations')).json()).organizations || [];
    const orgB = orgsB.find((organization) => organization.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    // O usuário B permanece no tenant independente dele durante o fluxo.

    const marker = `E2E CRM ${Date.now()}`;
    const members = await pageA.request.get('/api/admin/members');
    const currentUserId = await sessionUser(pageA);
    const target = (await members.json()).members?.find((member) => member.id !== currentUserId && member.status === 'active');
    const leadResponse = await pageA.request.post('/api/crm/leads', {
      data: {
        companyName: marker,
        contactName: 'Contato CRM E2E',
        email: `crm-${Date.now()}@example.invalid`,
        phone: '11999999999',
        estimatedValue: 12500,
        source: 'e2e',
        stage: 'qualification',
        nextFollowUp: '2026-12-01T10:00:00.000Z',
        notes: 'Registro temporário de validação real.'
      }
    });
    expect(leadResponse.status()).toBe(201);
    const lead = (await leadResponse.json()).lead;
    leadId = lead.id;
    expect(lead.organization_id).toBe(orgA.id);

    const searched = await pageA.request.get(`/api/crm/leads?search=${encodeURIComponent(marker)}`);
    expect(searched.status()).toBe(200);
    expect((await searched.json()).leads.some((item) => item.id === leadId)).toBe(true);

    const edited = await pageA.request.patch(`/api/crm/leads/${leadId}`, {
      data: { companyName: `${marker} Editado`, contactName: 'Contato CRM Editado', estimatedValue: 14000, stage: 'meeting' }
    });
    expect(edited.status()).toBe(200);
    expect((await edited.json()).lead.stage).toBe('meeting');

    const activityResponse = await pageA.request.post(`/api/crm/leads/${leadId}/activities`, {
      data: { type: 'call', title: 'Ligação de qualificação', scheduledAt: '2026-12-01T10:00:00.000Z', nextAction: 'Enviar proposta' }
    });
    expect(activityResponse.status()).toBe(201);
    const activity = (await activityResponse.json()).activity;
    const followUpResponse = await pageA.request.post(`/api/crm/leads/${leadId}/activities`, {
      data: { type: 'follow_up', title: 'Follow-up comercial', scheduledAt: '2026-12-02T10:00:00.000Z', status: 'planned' }
    });
    expect(followUpResponse.status()).toBe(201);
    const followUp = (await followUpResponse.json()).activity;
    expect((await (await pageA.request.get(`/api/crm/leads/${leadId}/activities`)).json()).activities.map((item) => item.id)).toEqual(expect.arrayContaining([activity.id, followUp.id]));
    expect((await pageA.request.patch(`/api/crm/activities/${activity.id}`, { data: { status: 'completed', result: 'Contato realizado' } })).status()).toBe(200);

    if (target) {
      expect((await pageA.request.post(`/api/crm/leads/${leadId}/transfer`, { data: { targetUserId: target.id, reason: 'Distribuição de carteira E2E' } })).status()).toBe(200);
    }

    const conversion = await pageA.request.post(`/api/crm/leads/${leadId}/convert`, {
      data: { legalName: `${marker} Cliente`, tradeName: marker, taxId: `E2E${Date.now()}`, contactName: 'Contato CRM E2E', email: `crm-client-${Date.now()}@example.invalid`, phone: '11999999999' }
    });
    expect(conversion.status()).toBe(201);
    const converted = await conversion.json();
    customerId = converted.customer?.id || converted.id;
    expect(customerId).toBeTruthy();
    expect((await (await pageA.request.get(`/api/crm/leads/${leadId}`)).json()).lead.conversion_status).toBe('converted');

    const duplicate = await pageA.request.post('/api/crm/customers', { data: { legalName: `${marker} Cliente`, taxId: `E2E-DUP-${Date.now()}` } });
    expect([400, 409]).toContain(duplicate.status());

    const contactResponse = await pageA.request.post(`/api/crm/customers/${customerId}/contacts`, { data: { name: 'Contato Principal E2E', email: `contact-${Date.now()}@example.invalid`, phone: '11988887777', isPrimary: true } });
    expect(contactResponse.status()).toBe(201);
    contactId = (await contactResponse.json()).contact.id;
    expect((await (await pageA.request.get(`/api/crm/customers/${customerId}`)).json()).contacts.some((item) => item.id === contactId)).toBe(true);
    expect((await pageA.request.patch(`/api/crm/contacts/${contactId}`, { data: { name: 'Contato Principal Editado', isPrimary: true } })).status()).toBe(200);

    const services = (await (await pageA.request.get('/api/catalog/services?status=active')).json()).services || [];
    const service = services.find((item) => item.status === 'active');
    expect(service?.id).toBeTruthy();
    const contractResponse = await pageA.request.post('/api/contracts', { data: { customerId, contractNumber: `${marker} Contrato`, startDate: '2026-12-01', endDate: '2027-12-31', status: 'draft', items: [{ serviceId: service.id, quantity: 2, discountAmount: 0 }] } });
    expect(contractResponse.status()).toBe(201);
    const createdContract = await contractResponse.json();
    contractId = createdContract.contract.id;
    expect(Number(createdContract.items?.[0]?.final_unit_price ?? createdContract.total_amount / 2)).toBe(Number(service.reference_price));

    const persisted = await pageA.request.get(`/api/contracts/${contractId}`);
    expect(persisted.status()).toBe(200);
    expect((await persisted.json()).items[0].service_id).toBe(service.id);

    await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } });
    expect([403, 404]).toContain((await pageB.request.get(`/api/crm/customers/${customerId}`)).status());
    expect([403, 404]).toContain((await pageB.request.get(`/api/contracts/${contractId}`)).status());
    expect((await pageA.request.post(`/api/contracts/${contractId}/archive`)).status()).toBe(200);
    expect((await pageA.request.post(`/api/crm/customers/${customerId}/archive`)).status()).toBe(200);
  } finally {
    if (contractId) await pageA.request.post(`/api/contracts/${contractId}/archive`).catch(() => {});
    if (contactId) await pageA.request.post(`/api/crm/contacts/${contactId}/archive`).catch(() => {});
    if (customerId) await pageA.request.post(`/api/crm/customers/${customerId}/archive`).catch(() => {});
    if (leadId) await pageA.request.post(`/api/crm/leads/${leadId}/archive`).catch(() => {});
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

async function sessionUser(page) {
  return (await (await page.request.get('/api/auth/session')).json()).user.id;
}
