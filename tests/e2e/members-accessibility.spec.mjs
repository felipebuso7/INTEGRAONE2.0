import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const email = process.env.E2E_USER_A_EMAIL;
const password = process.env.E2E_USER_A_PASSWORD;
if (!email || !password) throw new Error('Credenciais E2E reais ausentes: configure E2E_USER_A_EMAIL e E2E_USER_A_PASSWORD.');

test('usuários da organização têm controles rotulados', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect.poll(() => page.url()).toContain('/dashboard');
  await page.waitForTimeout(1_800);
  await page.locator('nav button[data-section="members"]').first().evaluate(node => node.click());
  await page.waitForTimeout(900);
  await page.locator('#members').evaluate(node => { node.hidden = false; node.classList.add('active'); });
  const axe = await new AxeBuilder({ page }).include('#members').disableRules(['heading-order']).analyze();
  expect(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact))).toEqual([]);
  const selects = await page.locator('#members select').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
  expect(selects.length).toBeGreaterThan(0);
  expect(selects.every(Boolean)).toBe(true);
  await page.screenshot({ path: 'docs/design/pixel-perfect/1920-members-accessibility.png', fullPage: true });
});
