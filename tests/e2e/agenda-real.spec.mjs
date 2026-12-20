import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('Agenda real: CRUD, vínculos, recorrência, histórico e isolamento', async ({ browser }) => {
  test.setTimeout(120000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let eventA;
  try {
    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    const orgA = (await (await pageA.request.get('/api/organizations')).json()).organizations?.[0];
    const orgsB = (await (await pageB.request.get('/api/organizations')).json()).organizations || [];
    const orgB = orgsB.find((item) => item.id !== orgA?.id);
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect((await pageA.request.post('/api/organizations/active', { data: { organizationId: orgA.id } })).status()).toBe(200);
    expect((await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } })).status()).toBe(200);

    const [customers, contracts, services, projects] = await Promise.all([
      json(pageA, '/api/crm/customers'), json(pageA, '/api/contracts'), json(pageA, '/api/catalog/services'), json(pageA, '/api/projects')
    ]);
    const project = projects.projects?.find((item) => { const linkedContract = contracts.contracts?.find((contractItem) => contractItem.id === item.contract_id); return item.status !== 'archived' && linkedContract && linkedContract.customer_id === item.client_id; });
    const customer = customers.customers?.find((item) => item.id === project?.client_id) || customers.customers?.[0];
    const contract = contracts.contracts?.find((item) => item.id === project?.contract_id && item.customer_id === customer?.id) || contracts.contracts?.find((item) => item.customer_id === customer?.id);
    const contractDetail = contract ? await json(pageA, `/api/contracts/${contract.id}`) : { items: [] };
    const service = services.services?.find((item) => item.status === 'active' && contractDetail.items?.some((contractItem) => contractItem.service_id === item.id));
    const tasks = project ? await json(pageA, `/api/projects/${project.id}`) : { tasks: [] };
    const starts = new Date(Date.now() + 86_400_000).toISOString();
    const ends = new Date(Date.now() + 90_000_000).toISOString();
    const body = {
      title: `E2E Agenda ${Date.now()}`,
      eventType: 'meeting', startsAt: starts, endsAt: ends, responsibleUserId: (await json(pageA, '/api/auth/session')).user.id,
      recurrenceRule: 'FREQ=WEEKLY;INTERVAL=1', recurrenceUntil: new Date(Date.now() + 15 * 86_400_000).toISOString(),
      participants: [{ name: 'Participante externo E2E', email: 'agenda-e2e@example.invalid' }],
      ...(customer ? { clientId: customer.id } : {}), ...(contract ? { contractId: contract.id } : {}),
      ...(service ? { serviceId: service.id } : {}), ...(project ? { projectId: project.id } : {}), ...(tasks.tasks?.[0] ? { taskId: tasks.tasks[0].id } : {})
    };
    let response = await pageA.request.post('/api/agenda/events', { data: body });
    const responseBody = await response.text();
    expect(response.status(), responseBody).toBe(201);
    eventA = JSON.parse(responseBody).event;
    expect(eventA.organization_id).toBe(orgA.id);
    expect((await pageA.request.get(`/api/agenda/events/${eventA.id}`)).status()).toBe(200);
    for (const [index, eventType] of ['appointment', 'kickoff', 'training', 'ritual', 'follow_up', 'task'].entries()) {
      const slotStart = new Date(Date.now() + (3 + index) * 86_400_000).toISOString();
      const slotEnd = new Date(Date.now() + (3 + index) * 86_400_000 + 60 * 60_000).toISOString();
      const typed = await pageA.request.post('/api/agenda/events', { data: { ...body, title: `${body.title} ${eventType}`, eventType, startsAt: slotStart, endsAt: slotEnd, recurrenceRule: null, recurrenceUntil: null, participants: [] } });
      expect(typed.status()).toBe(201);
    }
    const conflict = await pageA.request.post('/api/agenda/events', { data: { ...body, title: `${body.title} conflito`, eventType: 'appointment', participants: [] } });
    expect(conflict.status()).toBe(201);
    expect((await conflict.json()).conflict).toBe(true);
    expect((await pageA.request.get(`/api/agenda/events?search=${encodeURIComponent('E2E Agenda')}`)).status()).toBe(200);
    expect((await pageA.request.get(`/api/agenda/events?from=${encodeURIComponent(starts)}`)).status()).toBe(200);
    expect(eventA.occurrences.length).toBeGreaterThan(1);
    response = await pageA.request.patch(`/api/agenda/events/${eventA.id}`, { data: { title: `${body.title} editado` } });
    expect(response.status()).toBe(200);
    response = await pageA.request.post(`/api/agenda/events/${eventA.id}/reschedule`, { data: { startsAt: new Date(Date.now() + 2 * 86_400_000).toISOString(), endsAt: new Date(Date.now() + 2 * 86_400_000 + 90 * 60_000).toISOString() } });
    expect(response.status()).toBe(200);
    expect((await pageA.request.post(`/api/agenda/events/${eventA.id}/complete`, { data: { result: 'Concluído no E2E.' } })).status()).toBe(200);
    expect((await pageA.request.get(`/api/agenda/events/${eventA.id}/history`)).status()).toBe(200);
    await pageA.reload();
    expect((await pageA.request.get(`/api/agenda/events/${eventA.id}`)).status()).toBe(200);

    expect([403, 404]).toContain((await pageB.request.get(`/api/agenda/events/${eventA.id}`)).status());
    expect([403, 404]).toContain((await pageB.request.patch(`/api/agenda/events/${eventA.id}`, { data: { title: 'Acesso cruzado' } })).status());
    expect([403, 404]).toContain((await pageB.request.post(`/api/agenda/events/${eventA.id}/cancel`, { data: { reason: 'Acesso cruzado' } })).status());
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

async function json(page, path) { const response = await page.request.get(path); expect(response.ok()).toBeTruthy(); return response.json(); }
async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
  await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
}
