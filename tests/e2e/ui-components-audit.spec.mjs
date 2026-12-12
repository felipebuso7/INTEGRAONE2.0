import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const email = process.env.E2E_USER_A_EMAIL;
const password = process.env.E2E_USER_A_PASSWORD;
if (!email || !password) throw new Error('Credenciais E2E reais ausentes: configure E2E_USER_A_EMAIL e E2E_USER_A_PASSWORD.');

async function login(page) {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect.poll(() => page.url()).toContain('/dashboard');
  await page.waitForTimeout(900);
}

test('componentes reais compartilham dimensões e estados', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await page.getByRole('button', { name: 'Leads', exact: true }).click();
  await expect(page.locator('#io-lead-results')).toBeVisible();

  const controls = await page.locator('#leads input, #leads select, #leads textarea, #leads button.io-button').evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().height > 0).map((node) => ({
    tag: node.tagName,
    height: node.getBoundingClientRect().height,
    minHeight: getComputedStyle(node).minHeight,
    radius: getComputedStyle(node).borderRadius
  })));
  expect(controls.length).toBeGreaterThan(5);
  expect(controls.filter((item) => item.tag !== 'TEXTAREA').every((item) => item.height >= 36 && item.height <= 48)).toBe(true);
  expect(new Set(controls.map((item) => item.radius)).size).toBeLessThanOrEqual(3);

  const listAxe = await new AxeBuilder({ page }).include('#leads').disableRules(['heading-order']).analyze();
  expect(listAxe.violations.filter((item) => ['critical', 'serious'].includes(item.impact))).toEqual([]);

  await page.getByRole('button', { name: 'Criar novo lead', exact: true }).click();
  await expect(page.locator('[data-lead-drawer]')).toHaveClass(/open/);
  const drawer = await page.locator('[data-lead-drawer]').evaluate((node) => ({
    width: node.getBoundingClientRect().width,
    footer: node.querySelector('.io-drawer-footer')?.getBoundingClientRect().height,
    bodyOverflow: getComputedStyle(node.querySelector('.io-drawer-body')).overflowY
  }));
  expect(drawer.width).toBeLessThanOrEqual(560);
  expect(drawer.footer).toBeGreaterThanOrEqual(60);
  expect(drawer.bodyOverflow).toBe('auto');
  const drawerAxe = await new AxeBuilder({ page }).include('[data-lead-drawer]').disableRules(['heading-order']).analyze();
  expect(drawerAxe.violations.filter((item) => ['critical', 'serious'].includes(item.impact))).toEqual([]);
  await page.screenshot({ path: 'docs/design/components/after-leads-drawer-1440.png', fullPage: true });
  await page.locator('[data-close-drawer]').first().click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Criar novo lead', exact: true }).click();
  await expect(page.locator('[data-lead-drawer]')).toHaveClass(/open/);
  const mobile = await page.locator('[data-lead-drawer] input, [data-lead-drawer] select').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
  expect(mobile.filter((height) => height < 40 || height > 48).length).toBe(0);
  await page.screenshot({ path: 'docs/design/components/after-leads-drawer-390.png', fullPage: true });
});
