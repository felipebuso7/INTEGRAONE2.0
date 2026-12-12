import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const email = process.env.E2E_USER_A_EMAIL;
const password = process.env.E2E_USER_A_PASSWORD;
if (!email || !password) throw new Error('Credenciais E2E reais ausentes: configure E2E_USER_A_EMAIL e E2E_USER_A_PASSWORD.');

test('login mantém card de conteúdo e não exibe tela quebrada na transição', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('#auth > form#login')).toBeVisible();
  const before = await page.locator('#auth > form#login').boundingBox();
  expect(before?.height).toBeLessThan(900);
  expect(Math.abs((before?.y || 0) + (before?.height || 0) / 2 - 450)).toBeLessThan(80);
  await page.screenshot({ path: 'docs/design/bugfix/after-login-1440.png' });
  const loginAxe = await new AxeBuilder({ page }).include('#auth').disableRules(['landmark-no-duplicate-banner']).analyze();
  expect(loginAxe.violations.filter(item => ['critical', 'serious'].includes(item.impact))).toEqual([]);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('#auth > form#login')).toBeVisible();
  const mobileLogin = await page.locator('#auth > form#login').boundingBox();
  expect(mobileLogin?.height).toBeLessThan(844);
  expect(mobileLogin?.x || 0).toBeGreaterThanOrEqual(0);
  expect((mobileLogin?.x || 0) + (mobileLogin?.width || 0)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'docs/design/bugfix/after-login-390.png' });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('#auth > form#login')).toBeVisible();

  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  const frames = [];
  const sample = async () => {
    try { frames.push(await page.evaluate(() => ({ path: location.pathname, authVisible: Boolean(document.querySelector('#auth') && getComputedStyle(document.querySelector('#auth')).visibility !== 'hidden' && getComputedStyle(document.querySelector('#auth')).display !== 'none'), authClass: document.body.className, ready: document.body.classList.contains('auth-ready'), appVisible: getComputedStyle(document.querySelector('#app')).display !== 'none' }))); } catch { /* a troca de página está em andamento */ }
  };
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect.poll(async () => {
    await sample();
    return page.url().includes('/dashboard') && await page.locator('#app').isVisible();
  }, { timeout: 15000, intervals: [50, 100, 250] }).toBe(true);
  await expect.poll(() => page.url()).toContain('/dashboard');
  await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.io-phase1-nav [data-section]').first()).toBeVisible({ timeout: 15000 });
  expect(frames.filter(frame => frame.path.includes('dashboard') && frame.authVisible)).toHaveLength(0);
  await page.screenshot({ path: 'docs/design/bugfix/after-dashboard-1440.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'docs/design/bugfix/after-dashboard-390.png' });
  await page.setViewportSize({ width: 1440, height: 900 });
  const axe = await new AxeBuilder({ page }).include('#app').disableRules(['heading-order', 'landmark-no-duplicate-banner']).analyze();
  expect(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact))).toEqual([]);
});

test('sidebar mantém espaçamento uniforme no desktop e mobile', async ({ page }) => {
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect.poll(() => page.url()).toContain('/dashboard');
  await expect(page.locator('.io-phase1-nav [data-section]').first()).toBeVisible({ timeout: 15000 });
  await page.setViewportSize({ width: 1440, height: 900 });
  const measure = async () => page.locator('.io-phase1-nav [data-section]').evaluateAll(buttons => buttons.filter(button => getComputedStyle(button).display !== 'none' && !button.hidden).map(button => { const box = button.getBoundingClientRect(); return { top: box.top, bottom: box.bottom, height: box.height }; }));
  const desktopItems = await measure();
  expect(desktopItems.length).toBeGreaterThan(2);
  expect(desktopItems.slice(1).every((item, index) => item.top - desktopItems[index].bottom >= 4)).toBe(true);
  await page.screenshot({ path: 'docs/design/bugfix/after-sidebar-1440.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.locator('.io-phase1-mobile-toggle:visible, body > header .shell-menu-toggle:visible').first();
  if (await toggle.count()) await toggle.click();
  const mobileItems = await page.locator('.io-phase1-nav [data-section]').evaluateAll(buttons => buttons.filter(button => getComputedStyle(button).display !== 'none' && !button.hidden).map(button => { const box = button.getBoundingClientRect(); return { top: box.top, bottom: box.bottom }; }));
  expect(mobileItems.length).toBeGreaterThan(2);
  expect(mobileItems.slice(1).every((item, index) => item.top - mobileItems[index].bottom >= 4)).toBe(true);
  await page.screenshot({ path: 'docs/design/bugfix/after-sidebar-390.png' });
});
