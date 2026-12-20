import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_B_EMAIL', 'E2E_USER_A_PASSWORD', 'E2E_USER_B_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('cadastro público removido e associação administrativa protegida', async ({ browser }) => {
  test.setTimeout(60000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  try {
    await pageA.goto('/');
    await expect(pageA.getByRole('heading', { name: 'Entrar no Integral One', exact: true })).toBeVisible();
    await expect(pageA.locator('#register')).toHaveCount(0);
    await expect(pageA.locator('#passwordReset')).toHaveCount(1);
    expect((await pageA.request.post('/api/auth/register', { data: { name: 'Não permitido', email: 'blocked@example.invalid', password: 'invalid-password' } })).status()).toBe(404);
    expect((await pageA.request.get('/api/auth/session')).status()).toBe(401);

    await login(pageA, process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
    expect((await pageA.request.get('/api/admin/members')).status()).toBe(200);

    await login(pageB, process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
    expect((await pageB.request.post('/api/admin/members', { data: { email: process.env.E2E_USER_A_EMAIL, role: 'admin' } })).status()).toBe(403);
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

async function login(page, email, password) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^(Dashboard|Minha conta)$/ })).toBeVisible();
}
