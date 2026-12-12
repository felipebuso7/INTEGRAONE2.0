import { test, expect } from '@playwright/test';

test('Demonstração Monte: lead convertido e contrato com dois serviços', async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await login(page, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    const servicesResponse = await page.request.get('/api/catalog/services?status=active');
    expect(servicesResponse.status()).toBe(200);
    const services = (await servicesResponse.json()).services || [];
    const iso = services.find((item) => item.name === 'Consultoria e Implantação ISO 9001');
    const training = services.find((item) => item.name === 'Treinamento WeHandle');
    expect(iso?.id).toBeTruthy();
    expect(training?.id).toBeTruthy();
    expect(Number(iso.reference_price)).toBe(20_000);
    expect(Number(training.reference_price)).toBe(10_000);

    const leadsResponse = await page.request.get('/api/crm/leads?search=monte.homologacao@example.com');
    expect(leadsResponse.status()).toBe(200);
    let lead = ((await leadsResponse.json()).leads || []).find((item) => item.email === 'monte.homologacao@example.com');
    if (!lead) {
      const created = await page.request.post('/api/crm/leads', { data: { companyName: 'Monte Engenharia e Serviços Ltda.', contactName: 'Responsável comercial da Monte', email: 'monte.homologacao@example.com', phone: '11999991234', source: 'event', stage: 'new', serviceInterest: 'Consultoria e Implantação ISO 9001', estimatedValue: 'R$ 30.000,00', notes: 'Lead criado para demonstração do fluxo comercial.' } });
      expect(created.status()).toBe(201);
      lead = (await created.json()).lead;
    }
    expect(lead.company_name).toBe('Monte Engenharia e Serviços Ltda.');
    let customer = ((await (await page.request.get('/api/crm/customers')).json()).customers || []).find((item) => item.source_lead_id === lead.id);
    if (!customer) {
      const conversion = await page.request.post(`/api/crm/leads/${lead.id}/convert`, { data: { legalName: lead.company_name, tradeName: lead.company_name, contactName: lead.contact_name, email: lead.email, phone: lead.phone, status: 'active' } });
      expect(conversion.status()).toBe(201);
      customer = ((await (await page.request.get('/api/crm/customers')).json()).customers || []).find((item) => item.source_lead_id === lead.id);
    }
    expect(customer?.id).toBeTruthy();
    expect((await (await page.request.get(`/api/crm/leads/${lead.id}`)).json()).lead.conversion_status).toBe('converted');

    const existing = ((await (await page.request.get('/api/contracts')).json()).contracts || []).find((item) => item.customer_id === customer.id && item.contract_number === 'MONTE-HOM-001');
    if (existing) {
      const detail = await page.request.get(`/api/contracts/${existing.id}`);
      expect(detail.status()).toBe(200);
      const body = await detail.json();
      expect(body.items.map((item) => item.service_id).sort()).toEqual([iso.id, training.id].sort());
      expect(Number(body.contract.total_amount)).toBe(30_000);
      expect(Number(body.contract.installment_count)).toBe(10);
      expect(body.contract.payment_periodicity).toBe('monthly');
      expect(Number(body.contract.measurement_count)).toBe(10);
      return;
    }
    const createdContract = await page.request.post('/api/contracts', { data: { customerId: customer.id, contractNumber: 'MONTE-HOM-001', startDate: new Date().toISOString().slice(0, 10), status: 'draft', installmentCount: 10, paymentPeriodicity: 'monthly', measurementCount: 10, notes: 'Cenário demonstrativo Monte.', items: [{ serviceId: iso.id, quantity: 1, discountAmount: 0 }, { serviceId: training.id, quantity: 1, discountAmount: 0 }] } });
    expect(createdContract.status()).toBe(201);
    const contract = (await createdContract.json()).contract;
    expect(Number(contract.total_amount)).toBe(30_000);
    expect(Number(contract.installment_count)).toBe(10);
    expect(contract.payment_periodicity).toBe('monthly');
    expect(Number(contract.measurement_count)).toBe(10);
  } finally {
    await context.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#auth input').nth(0).fill(email);
  await page.locator('#auth input').nth(1).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 30_000 });
}
