import { test, expect } from '@playwright/test';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_A_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('navegação comercial abre as listas de leads, clientes e contratos', async ({ page }) => {
  if (missing.length) throw new Error(`Credenciais E2E ausentes: ${missing.join(', ')}`);
  await page.setViewportSize({ width: 1440, height: 900 });

  const consoleErrors = [];
  let nativeDialogOpened = false;
  page.on('dialog', async dialog => { nativeDialogOpened = true; await dialog.dismiss(); });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type="submit"]').click();
  await page.waitForTimeout(3000);
  await expect(page.locator('nav button[data-section="leads"]')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1200);

  expect(await page.locator('nav button[data-section] button').count()).toBe(0);
  expect(await page.locator('nav [data-favorite-section]:visible').count()).toBe(0);
  // O AppShell atual usa um único cabeçalho autenticado visível; o teste deve
  // impedir duplicidade, não exigir a remoção do cabeçalho funcional.
  expect(await page.locator('.io-phase1-topbar:visible').count()).toBe(1);
  expect(await page.locator('nav button[data-section="customers"]').count()).toBe(1);
  expect(await page.locator('nav button[data-section="contracts"]').count()).toBe(1);

  for (const section of ['leads', 'customers', 'contracts']) {
    const navigationButton = page.locator(`nav button[data-section="${section}"]`);
    await navigationButton.click();
    await expect(page.locator(`#${section}`)).toBeVisible({ timeout: 5000 });
    await expect(navigationButton).toHaveAttribute('aria-current', 'page');
    if (section === 'contracts') {
      await expect(page.locator('#contractCreate label label')).toHaveCount(0);
      await expect(page.locator('#contractCreate')).not.toContainText('Customer Id');
      await expect(page.locator('#contractCreate')).not.toContainText('Contract Number');
      await expect(page.locator('#contractCreate')).not.toContainText('Start Date');
      await expect(page.locator('#contractCreate')).not.toContainText('End Date');
    }
    if (section === 'leads') {
      await expect(page.locator('#io-lead-results')).not.toContainText('NaN');
      await page.getByRole('button', { name: 'Criar novo lead' }).click();
      await expect(page.locator('#io-lead-value')).toHaveValue('');
      await expect(page.locator('[data-lead-drawer]')).not.toContainText('NaN');
      await page.locator('#io-lead-phone').fill('1134567890');
      await expect(page.locator('#io-lead-phone')).toHaveValue('(11) 3456-7890');
      await page.locator('#io-lead-phone').fill('11999999999');
      await expect(page.locator('#io-lead-phone')).toHaveValue('(11) 99999-9999');
      await page.locator('#io-lead-value').fill('150050');
      await expect(page.locator('#io-lead-value')).toHaveValue('R$ 1.500,50');
      const alignedFields = await page.evaluate(() => ['#io-lead-service', '#io-lead-value'].map((selector) => document.querySelector(selector)?.getBoundingClientRect().top));
      expect(Math.abs(alignedFields[0] - alignedFields[1])).toBeLessThanOrEqual(1);
      await page.screenshot({ path: 'docs/design/leads-form/lead-form-1440.png', fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: 'docs/design/leads-form/lead-form-390.png', fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator('[data-close-drawer]').first().click();
      const archiveButton = page.locator('#io-lead-results [data-archive]:visible').first();
      if (await archiveButton.count()) {
        await archiveButton.click();
        await expect(page.locator('.io-archive-dialog')).toBeVisible();
        await expect(page.locator('#io-archive-justification')).toBeVisible();
        await page.screenshot({ path: 'docs/design/leads-archive/archive-dialog-1440.png', fullPage: true });
        await page.locator('[data-archive-close]').first().click();
        expect(nativeDialogOpened).toBe(false);
      }
    }
    await page.screenshot({ path: `docs/design/final/navigation/${section}-1440.png`, fullPage: true });
  }

  expect(consoleErrors.filter((message) => /Invalid left-hand side|Hydration/i.test(message))).toEqual([]);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'docs/design/final/navigation/commercial-390.png', fullPage: true });
});
