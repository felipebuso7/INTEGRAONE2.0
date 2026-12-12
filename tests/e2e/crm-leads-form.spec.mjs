import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_A_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('CRM leads: formulário, bordas, persistência e isolamento', async ({ browser }) => {
  test.setTimeout(120_000);
  if (missing.length) throw new Error(`Credenciais E2E ausentes: ${missing.join(', ')}`);

  const context = await browser.newContext();
  const page = await context.newPage();
  const createdIds = [];
  const marker = `QA Leads ${Date.now()}`;

  try {
    await login(page, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    const organizations = (await (await page.request.get('/api/organizations')).json()).organizations || [];
    expect(organizations[0]?.id).toBeTruthy();
    await expect((await page.request.post('/api/organizations/active', { data: { organizationId: organizations[0].id } })).status()).toBe(200);

    const validPhones = ['1134567890', '11999999999'];
    const validValues = ['R$ 0,00', 'R$ 0,01', 'R$ 99,90', 'R$ 1.500,50', 'R$ 100.000,00'];
    for (const phone of validPhones) {
      const response = await createLead(page, `${marker} telefone ${phone}`, { phone, estimatedValue: 'R$ 1.500,50' });
      expect(response.status()).toBe(201);
      const lead = (await response.json()).lead;
      createdIds.push(lead.id);
      expect(lead.phone).toBe(phone);
      expect(Number(lead.estimated_value)).toBe(1500.5);
    }
    for (const value of validValues) {
      const response = await createLead(page, `${marker} valor ${value}`, { phone: '11999999999', estimatedValue: value });
      expect(response.status()).toBe(201);
      const lead = (await response.json()).lead;
      createdIds.push(lead.id);
      expect(Number(lead.estimated_value)).toBeCloseTo(Number(value.replace(/R\$\s*/, '').replace(/\./g, '').replace(',', '.')), 2);
    }

    for (const [name, payload] of [
      ['empresa ausente', { companyName: '', contactName: 'Contato' }],
      ['contato ausente', { companyName: `${marker} inválido`, contactName: '' }],
      ['e-mail inválido', { companyName: `${marker} e-mail`, contactName: 'Contato', email: 'invalido' }],
      ['telefone incompleto', { companyName: `${marker} telefone`, contactName: 'Contato', phone: '11999' }],
      ['telefone não numérico', { companyName: `${marker} texto`, contactName: 'Contato', phone: 'telefone' }],
      ['valor inválido', { companyName: `${marker} valor inválido`, contactName: 'Contato', estimatedValue: 'R$ NaN' }]
    ]) {
      const response = await createLead(page, `${marker} ${name}`, payload);
      expect([400, 422]).toContain(response.status());
      expect((await page.request.get(`/api/crm/leads?search=${encodeURIComponent(`${marker} ${name}`)}`)).status()).toBe(200);
      const rows = (await (await page.request.get(`/api/crm/leads?search=${encodeURIComponent(`${marker} ${name}`)}`)).json()).leads || [];
      expect(rows).toHaveLength(0);
    }

    await openLeads(page);
    await dismissOnboarding(page);
    await expect(page.locator('#io-lead-results')).toBeVisible();
    await expect(page.locator('[data-lead-drawer]')).toHaveAttribute('aria-hidden', 'true');
    await page.locator('[data-new-lead]').click();
    const form = page.locator('#io-lead-form');
    await page.route('**/api/crm/leads', async route => {
      if (route.request().method() === 'POST') return route.abort('failed');
      return route.continue();
    });
    await form.locator('[name="companyName"]').fill(`${marker} API indisponível`);
    await form.locator('[name="contactName"]').fill('Contato API');
    await form.locator('[name="phone"]').fill('11999999999');
    await form.locator('[data-save-lead]').click();
    await expect(page.locator('#io-lead-toast')).toContainText('Não foi possível salvar o lead.');
    await page.unroute('**/api/crm/leads');
    await form.locator('[data-close-drawer]').click();
    await page.locator('[data-new-lead]').click();
    await form.locator('[name="companyName"]').fill(`${marker} UI`);
    await form.locator('[name="contactName"]').fill('Contato UI');
    await form.locator('[name="email"]').fill(`${Date.now()}@example.invalid`);
    await form.locator('[name="phone"]').fill('11999999999');
    await expect(form.locator('[name="phone"]')).toHaveValue('(11) 99999-9999');
    await form.locator('[name="estimatedValue"]').fill('150050');
    await expect(form.locator('[name="estimatedValue"]')).toHaveValue('R$ 1.500,50');
    await form.locator('[name="source"]').selectOption('event');
    await form.locator('[name="stage"]').selectOption('qualification');
    await form.locator('[name="nextFollowUp"]').fill('2026-12-01T10:00');
    await form.locator('[name="notes"]').fill('Teste funcional de persistência.');
    await Promise.all([
      form.locator('[data-save-lead]').click(),
      form.locator('[data-save-lead]').click()
    ]);
    await expect(page.locator('#io-lead-toast')).toContainText('Lead criado com sucesso.');
    const uiCompany = `${marker} UI`;
    const created = await findLead(page, uiCompany);
    createdIds.push(created.id);
    expect(created).toMatchObject({ company_name: uiCompany, contact_name: 'Contato UI', phone: '11999999999', source: 'event', stage: 'qualification', notes: 'Teste funcional de persistência.' });
    expect(Number(created.estimated_value)).toBe(1500.5);

    await page.reload();
    await openLeads(page);
    await dismissOnboarding(page);
    await expect(page.locator('#io-lead-results')).toBeVisible();
    await page.locator('#io-lead-search').fill(uiCompany);
    await expect(page.locator('#io-lead-results')).toContainText(uiCompany);
    await page.locator(`[data-edit="${created.id}"]`).click();
    const edit = page.locator('#io-lead-form');
    await expect(page.locator('#io-lead-drawer-title')).toHaveText('Editar lead');
    await edit.locator('[name="phone"]').fill('1134567890');
    await edit.locator('[name="estimatedValue"]').fill('10000000');
    await edit.locator('[name="notes"]').fill('Lead editado e persistido.');
    await edit.locator('[data-save-lead]').click();
    await expect(page.locator('#io-lead-toast')).toContainText('Lead atualizado com sucesso.');
    const persisted = await getLead(page, created.id);
    expect(persisted.phone).toBe('1134567890');
    expect(Number(persisted.estimated_value)).toBe(100000);
    expect(persisted.notes).toBe('Lead editado e persistido.');

    const duplicate = await createLead(page, uiCompany, { contactName: 'Contato UI', phone: '1134567890' });
    expect([400, 409]).toContain(duplicate.status());

    const crossTenant = await browser.newContext();
    const other = await crossTenant.newPage();
    try {
      if (process.env.E2E_USER_B_EMAIL && process.env.E2E_USER_B_PASSWORD) {
        await login(other, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
        const otherOrganizations = (await (await other.request.get('/api/organizations')).json()).organizations || [];
        const otherOrg = otherOrganizations.find((item) => item.id !== organizations[0].id);
        if (otherOrg) {
          await expect((await other.request.post('/api/organizations/active', { data: { organizationId: otherOrg.id } })).status()).toBe(200);
          expect([403, 404]).toContain((await other.request.get(`/api/crm/leads/${created.id}`)).status());
          expect([403, 404]).toContain((await other.request.patch(`/api/crm/leads/${created.id}`, { data: { companyName: 'Acesso indevido', contactName: 'Bloqueado' } })).status());
        } else test.info().annotations.push({ type: 'blocked', description: 'Usuário B não possui segundo tenant independente.' });
      } else test.info().annotations.push({ type: 'blocked', description: 'Identidade B ausente para teste bilateral.' });
    } finally { await crossTenant.close(); }
  } finally {
    for (const id of createdIds) await page.request.post(`/api/crm/leads/${id}/archive`).catch(() => {});
    await context.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#auth input').nth(0).fill(email);
  await page.locator('#auth input').nth(1).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 30_000 });
  const continueLater = page.getByRole('button', { name: 'Continuar depois', exact: true });
  if (await continueLater.isVisible().catch(() => false)) await continueLater.click({ force: true });
  const dismissWelcome = page.getByRole('button', { name: 'Dispensar orientação', exact: true });
  if (await dismissWelcome.isVisible().catch(() => false)) await dismissWelcome.click({ force: true });
  await expect(page.getByRole('heading', { name: 'Vamos começar', exact: false })).toBeHidden({ timeout: 5_000 }).catch(() => {});
}

async function openLeads(page) {
  const leads = page.locator('nav button[data-section="leads"]');
  await expect(leads).toBeVisible({ timeout: 10_000 });
  await leads.click();
}

async function dismissOnboarding(page) {
  const welcome = page.locator('#io-welcome');
  if (await welcome.count() && await welcome.isVisible().catch(() => false)) {
    const resume = welcome.locator('[data-resume]');
    if (await resume.count()) await resume.click({ force: true });
    const dismiss = welcome.locator('[data-dismiss]');
    if (await dismiss.count() && await welcome.isVisible().catch(() => false)) await dismiss.click({ force: true });
  }
}

async function createLead(page, companyName, overrides = {}) {
  return page.request.post('/api/crm/leads', { data: { companyName, contactName: 'Contato QA', email: `${Date.now()}@example.invalid`, phone: '11999999999', estimatedValue: 'R$ 0,00', source: 'event', stage: 'new', notes: 'QA', ...overrides, companyName: overrides.companyName ?? companyName } });
}

async function findLead(page, companyName) {
  const response = await page.request.get(`/api/crm/leads?search=${encodeURIComponent(companyName)}`);
  expect(response.status()).toBe(200);
  const rows = (await response.json()).leads || [];
  const lead = rows.find((item) => item.company_name === companyName);
  expect(lead).toBeTruthy();
  return lead;
}

async function getLead(page, id) {
  const response = await page.request.get(`/api/crm/leads/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()).lead;
}
