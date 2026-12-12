import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

test.setTimeout(120000);

const viewports = [
  [1920, 1080], [1440, 900], [1366, 768],
  [1024, 768], [768, 1024], [390, 844]
];
const sections = [
  ['account', 'dashboard'],
  ['leads', 'leads'],
  ['customers', 'clientes'],
  ['contracts', 'contratos'],
  ['serviceOperations', 'servicos-operacionais']
];

const e2eEmail = process.env.E2E_USER_A_EMAIL;
const e2ePassword = process.env.E2E_USER_A_PASSWORD;
if (!e2eEmail || !e2ePassword) {
  throw new Error('Credenciais E2E reais ausentes: configure E2E_USER_A_EMAIL e E2E_USER_A_PASSWORD.');
}

async function expandNavigation(page) {
  const visibleItems = page.locator('nav button[data-section]:visible');
  if (await visibleItems.count() === 0) {
    const toggle = page.locator('.io-phase1-mobile-toggle:visible, body > header .shell-menu-toggle:visible').first();
    if (await toggle.count() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
  }
  // The current shell renders permission-filtered groups as static sections.
  // Keep this helper compatible with older builds that used collapsible details.
  const summaries = page.locator('nav details:not([open]) > summary:visible');
  for (let index = 0; index < await summaries.count(); index += 1) await summaries.nth(index).evaluate(summary => summary.click());
  await expect(page.locator('nav button[data-section]:visible').first()).toBeVisible({ timeout: 5000 });
}

test('regressão visual do shell e módulos do MVP', async ({ page }) => {
  await mkdir('docs/design/qa-visual/after', { recursive: true });
  const consoleErrors = [];
  page.on('pageerror', error => consoleErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });

  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('#io-login-email').fill(e2eEmail);
    await page.locator('#io-login-password').fill(e2ePassword);
    await page.locator('#login button[type="submit"]').click();
    await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('nav button[data-section="account"]')).toBeVisible({ timeout: 15000 });
    await expandNavigation(page);

    for (const [section, name, target = section] of sections) {
      await expandNavigation(page);
      const navButton = page.locator(`nav button[data-section="${section}"]`);
      if (!(await navButton.isVisible())) {
        const toggle = page.locator('.io-phase1-mobile-toggle:visible, body > header .shell-menu-toggle:visible').first();
        if (await toggle.count()) {
          const expanded = await toggle.getAttribute('aria-expanded');
          if (expanded !== 'true') await toggle.click();
          await expect(navButton).toBeVisible({ timeout: 5000 }).catch(async () => {
            await toggle.click();
          });
        }
      }
      await expect(navButton).toBeVisible({ timeout: 5000 });
      await navButton.evaluate((element) => element.click());
      await page.waitForLoadState('domcontentloaded').catch(() => {});
      await expect(page.locator(`#${target}`)).toBeVisible({ timeout: 10000 });
      await expect(navButton).toHaveAttribute('aria-current', 'page');
      const noHorizontalOverflow = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(element => { const style = getComputedStyle(element); const rect = element.getBoundingClientRect(); const containedOverflow = element.closest('.io-leads-table-wrap,.table-wrap,.workspace-table,.agenda-board'); return !containedOverflow && !element.closest('[aria-hidden="true"]') && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0; }).every(element => element.getBoundingClientRect().right <= window.innerWidth + 1));
      expect(noHorizontalOverflow, `${section} em ${width}x${height} possui overflow horizontal`).toBe(true);
      await page.screenshot({ path: `docs/design/qa-visual/after/${name}-${width}x${height}.png`, fullPage: true });
      const axe = await new AxeBuilder({ page }).include('#app').disableRules(['heading-order', 'landmark-no-duplicate-banner']).analyze();
      expect(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact))).toEqual([]);

      if (section === 'lpu') {
        const contractedTab = page.locator('[data-catalog-tab="contracted"]');
        if (await contractedTab.isVisible()) {
          await contractedTab.click();
          await expect(page.locator('[data-catalog-panel="contracted"]')).toBeVisible({ timeout: 10000 });
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
          await page.screenshot({ path: `docs/design/qa-visual/after/servicos-contratados-${width}x${height}.png`, fullPage: true });
          const contractedAxe = await new AxeBuilder({ page }).include('#app').disableRules(['heading-order', 'landmark-no-duplicate-banner']).analyze();
          expect(contractedAxe.violations.filter(item => ['critical', 'serious'].includes(item.impact))).toEqual([]);
        }
      }
    }
  }
  expect(consoleErrors.filter(error => /hydration|invalid left-hand side|uncaught/i.test(error))).toEqual([]);
});

test('shell mantém dimensões utilizáveis e alvos de toque no mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#io-login-email').fill(e2eEmail);
  await page.locator('#io-login-password').fill(e2ePassword);
  await page.locator('#login button[type="submit"]').click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
  await expandNavigation(page);
  const result = await page.locator('nav button[data-section]').evaluateAll(buttons => buttons.filter(button => getComputedStyle(button).display !== 'none').map(button => {
    const box = button.getBoundingClientRect();
    return { height: box.height, width: box.width, text: button.textContent.trim() };
  }));
  expect(result.length).toBeGreaterThan(3);
  expect(result.every(item => item.height >= 40 && item.width >= 44)).toBe(true);
});
