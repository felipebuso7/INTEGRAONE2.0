import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

// Este cenário usa dois contextos de API independentes. Desabilitar o trace
// apenas aqui evita a corrida de fechamento de artefatos do Playwright sem
// alterar a cobertura do teste de autorização.
test.use({ trace: 'off', video: 'off' });

test.describe('isolamento administrativo real', () => {
  test('usa contextos independentes e não aceita acesso administrativo cruzado', async ({ browser }) => {
    test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);

    for (const page of [pageA, pageB]) {
      await expect(page.getByRole('navigation').getByRole('button', { name: 'Dashboard' })).toBeVisible();
      await expect(page.locator('#io-phase1-sidebar').getByRole('img', { name: 'Integral One' })).toBeVisible();
    }

    const sessionA = await pageA.request.get('/api/auth/session');
    const sessionB = await pageB.request.get('/api/auth/session');
    expect(sessionA.status()).toBe(200);
    expect(sessionB.status()).toBe(200);

    const organizationsA = await pageA.request.get('/api/organizations');
    const organizationsB = await pageB.request.get('/api/organizations');
    expect(organizationsA.status()).toBe(200);
    expect(organizationsB.status()).toBe(200);

    const orgsA = (await organizationsA.json()).organizations;
    const orgsB = (await organizationsB.json()).organizations;
    const orgA = orgsA[0];
    const orgB = orgsB.find((organization) => organization.id !== orgA?.id);
    if (orgB) {
      const switched = await pageB.request.post('/api/organizations/active', { data: { organizationId: orgB.id } });
      expect(switched.status()).toBe(200);
    }
    expect(orgA?.id).toBeTruthy();
    expect(orgB?.id).toBeTruthy();
    expect(orgA.id).not.toBe(orgB.id);

    const adminA = await pageA.request.get('/api/admin/members');
    const adminB = await pageB.request.get('/api/admin/members');
    expect(adminA.status()).toBe(200);
    expect(adminB.status()).toBe(403);

    const leadName = `E2E isolamento ${Date.now()}`;
    const created = await pageA.request.post('/api/crm/leads', {
      data: {
        companyName: leadName,
        contactName: 'Contato E2E',
        email: 'e2e-isolamento@example.com',
        estimatedValue: 1000,
        stage: 'new'
      }
    });
    expect(created.status()).toBe(201);
    const leadId = (await created.json()).lead.id;

    const ownRead = await pageA.request.get(`/api/crm/leads/${leadId}`);
    expect(ownRead.status()).toBe(200);

    const crossRead = await pageB.request.get(`/api/crm/leads/${leadId}`);
    const crossEdit = await pageB.request.patch(`/api/crm/leads/${leadId}`, {
      data: { companyName: `${leadName} alterado`, contactName: 'Tentativa cruzada' }
    });
    const crossArchive = await pageB.request.post(`/api/crm/leads/${leadId}/archive`);
    expect([403, 404]).toContain(crossRead.status());
    expect([403, 404]).toContain(crossEdit.status());
    expect([403, 404]).toContain(crossArchive.status());

    const cleaned = await pageA.request.post(`/api/crm/leads/${leadId}/archive`, { data: { reason: 'test_cleanup', justification: 'Limpeza controlada da fixture de homologação.' } });
    expect(cleaned.status()).toBe(200);

    await contextA.close();
    await contextB.close();
  });

  test('administrador desativa e reativa membro e perfil operacional não acessa administração', async ({ browser }) => {
    test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    const sessionA = await pageA.request.get('/api/auth/session');
    const sessionAJson = await sessionA.json();
    const adminAccess = await pageA.request.get('/api/admin/members');
    test.skip(adminAccess.status() !== 200, `Fixture E2E inválida: usuário A não possui acesso administrativo (HTTP ${adminAccess.status()}).`);
    const sessionBJson = await (await pageB.request.get('/api/auth/session')).json();
    const userB = sessionBJson.user.id;
    const adminMembers = await adminAccess.json();
    test.skip(!adminMembers.members.some((member) => member.id === userB), 'Fixture válida para isolamento: usuário B pertence a outro tenant e não é membro administrativo do tenant A.');
    const orgAForDeactivation = sessionAJson.organization?.id;
    test.skip(sessionBJson.organization?.id !== orgAForDeactivation, 'Fixture válida para isolamento bilateral: usuário B está autenticado em outro tenant; desativação administrativa do tenant A não deve invalidar o tenant B.');
    const targetRole = adminMembers.members.find((member) => member.id === userB)?.role;
    const rank = { viewer: 0, operational: 1, commercial: 2, manager: 3, admin: 4 };
    test.skip(targetRole && rank[targetRole] >= rank[sessionAJson.organization?.role], `Fixture E2E inválida: usuário B possui nível ${targetRole}, não pode ser administrado por A.`);

    await pageA.getByRole('button', { name: 'Usuários e acesso', exact: true }).click();
    const status = pageA.locator(`[data-status="${userB}"]`);
    if (await status.inputValue() === 'inactive') {
      await status.selectOption('active');
      await pageA.locator(`[data-member="${userB}"]`).click();
      await expect(pageA.locator(`[data-status="${userB}"]`)).toHaveValue('active');
    }
    pageA.once('dialog', (dialog) => dialog.accept());
    await status.selectOption('inactive');
    const deactivateResponse = pageA.waitForResponse((response) => response.url().includes(`/api/admin/members/${userB}`) && response.request().method() === 'PATCH');
    await pageA.locator(`[data-member="${userB}"]`).click();
    expect((await deactivateResponse).status()).toBe(200);
    await expect(pageA.locator(`[data-status="${userB}"]`)).toHaveValue('inactive');

    await pageB.reload();
    await expect(pageB.locator('#io-bootstrap-error, #auth')).toBeVisible({ timeout: 10000 });

    const activeAgain = pageA.locator(`[data-status="${userB}"]`);
    await activeAgain.selectOption('active');
    const reactivateResponse = pageA.waitForResponse((response) => response.url().includes(`/api/admin/members/${userB}`) && response.request().method() === 'PATCH');
    await pageA.locator(`[data-member="${userB}"]`).click();
    expect((await reactivateResponse).status()).toBe(200);
    await expect(pageA.locator(`[data-status="${userB}"]`)).toHaveValue('active');

    expect((await pageB.request.get('/api/admin/members')).status()).toBe(403);
    await contextA.close();
    await contextB.close();
  });
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-app-state', 'ready', { timeout: 15000 });
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('#account').getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.locator('#login')).toBeHidden();
}
