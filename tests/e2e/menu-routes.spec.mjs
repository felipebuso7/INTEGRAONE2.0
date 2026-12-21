import { test, expect } from '@playwright/test';

test.use({trace:'off',video:'off',screenshot:'off'});
test.setTimeout(300000);

const email = process.env.E2E_USER_A_EMAIL;
const password = process.env.E2E_USER_A_PASSWORD;
if (!email || !password) throw new Error('Credenciais E2E reais ausentes.');

const routes = [
  ['account', '#account', 'Dashboard'],
  ['leads', '#leads', 'Leads'],
  ['customers', '#customers', 'Clientes'],
  ['contracts', '#contracts', 'Contratos'],
  ['lpu', '#catalogWorkspace', 'Catálogo e serviços'],
  ['serviceOperations', '#serviceOperations', 'Serviços operacionais'],
  ['projects', '#projects', 'Projetos e tarefas'],
  ['agenda', '#agenda', 'Agenda'],
  ['documents', '#documents', 'Documentos ISO'],
  ['training', '#trainings', 'Jornadas de treinamento'],
  ['allocations', '#allocations', 'Aloca'],
  ['standards', '#standards', 'Modelos de normas'],
  ['implementations', '#implementations', 'Implantações ISO'],
  ['measurements', '#measurements', 'Medições'],
  ['organization', '#organization', 'Ambiente da empresa'],
  ['members', '#members', 'Usuários']
];

async function openMenu(page) {
  const toggle = page.locator('.io-phase1-mobile-toggle:visible, body > header .shell-menu-toggle:visible').first();
  if (await toggle.count() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
}

test('rotas do menu renderizam telas reais e não geram erros', async ({ browser }) => {
  for (const [id, selector, heading] of routes) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    const apiResponses = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', response => { if (response.url().includes('/api/')) apiResponses.push({ url: response.url(), status: response.status() }); });
    try {
      await page.goto('/');
      await page.locator('#io-login-email').fill(email);
      await page.locator('#io-login-password').fill(password);
      await page.locator('#login button[type="submit"]').click();
      await expect(page.locator('#app')).toBeVisible({ timeout: 60000 });
      await expect(page.locator('nav[data-shell-state="ready"]')).toBeVisible({ timeout: 60000 });
      const button = page.locator(`nav button[data-section="${id}"]`).last();
      if (!(await button.count())) continue;
      await expect(button).toHaveCount(1, { timeout: 15000 });
      await button.evaluate((element) => element.click());
      await expect(page.locator(selector)).toBeVisible();
      await expect(page.locator('h1:visible, h2:visible').filter({ hasText: heading }).first()).toBeVisible({ timeout: 10000 });
      expect(apiResponses.filter(item => item.status >= 500), `${id} retornou erro 5xx`).toEqual([]);
      expect(errors.filter(error => /uncaught|invalid left-hand side|hydration|cannot read/i.test(error))).toEqual([]);
    } finally {
      await context.close();
    }
  }
});

test('portal não aparece no menu administrativo', async ({ page }) => {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.locator('#login button[type="submit"]').click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('nav button[data-section="portal"]')).toHaveCount(0);
});
