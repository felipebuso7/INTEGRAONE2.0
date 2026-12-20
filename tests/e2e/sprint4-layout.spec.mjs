import { test, expect } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test('Dashboard, calendário e administração com sessão real', async ({ page }) => {
  const { E2E_USER_A_EMAIL: email, E2E_USER_A_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error('Identidade de homologação ausente');
  const errors = [];
  page.on('pageerror', error => errors.push(error.name));
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.locator('#login button[type=submit]').click();
  await page.locator('#account [data-account-section="agenda"]').first().click();
  const calendar = page.locator('#agendaMiniCalendar');
  await expect(calendar.locator('tbody button').first()).toBeVisible();
  await expect(page.locator('#agenda .io-process')).toHaveCount(0);
  for (const width of [1440, 1280, 1024, 768, 390, 360, 640]) {
    await page.setViewportSize({ width, height: width === 640 ? 400 : 800 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    const filters = page.locator('#agendaMobileSidebarButton');
    if (width <= 900) {
      await filters.click();
      await expect(calendar).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(filters).toBeFocused();
      await expect(calendar).toBeHidden();
    } else {
      await expect(calendar).toBeVisible();
      await expect(filters).toBeHidden();
      expect(await page.locator('#agenda .agenda-main').evaluate(el => el.offsetWidth)).toBeGreaterThan(440);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const id of ['branding', 'auditAdmin']) {
    await page.locator('.io-phase1-nav [data-section="' + id + '"]').click();
    await expect(page.locator('#' + id + ' h1')).toBeVisible();
  }
  await expect(page.locator('#auditAdminList')).not.toContainText('Carregando');
  await expect(page.locator('#auditAdminList [role=alert]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
