import { test, expect } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off' });
test('entrada, teclado e recuperação sem disparar e-mail ou consultar dados privados', async ({ page }) => {
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/')) requests.push(path);
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(String(response.status()) + ' ' + new URL(response.url()).pathname);
  });
  await page.goto('/');
  const login = page.locator('#login');
  const recovery = page.locator('#passwordResetView');
  await expect(login).toBeVisible();
  await expect(page.locator('#register')).toHaveCount(0);
  await expect(page.locator('#io-login-email')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#io-login-password')).toBeFocused();
  await page.keyboard.press('Tab');
  const toggle = page.locator('#togglePassword');
  await expect(toggle).toBeFocused();
  for (const type of ['text', 'password']) {
    await page.keyboard.press('Enter');
    await expect(page.locator('#io-login-password')).toHaveAttribute('type', type);
    await expect(toggle.locator('svg')).toBeVisible();
  }
  for (const width of [1440, 1280, 1024, 768, 640, 390, 360]) {
    await page.setViewportSize({ width, height: 760 });
    for (const form of [login, recovery]) {
      await expect(form).toBeVisible();
      await expect(form === login ? recovery : login).toBeHidden();
      const bounds = await form.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.locator(form === login ? '#showRecovery' : '#backToLogin').press('Enter');
      await expect(page.locator(form === login ? '#io-reset-email' : '#io-login-email')).toBeFocused();
    }
  }
  await login.locator('button[type=submit]').click();
  await expect(page.locator('#io-login-email:invalid')).toBeFocused();
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test('portal público não consulta o tenant antes de entrar', async ({ page }) => {
  const failures = [];
  page.on('request', r => {
    if (new URL(r.url()).pathname.startsWith('/api/')) failures.push(new URL(r.url()).pathname);
  });
  page.on('pageerror', e => failures.push(e.message));
  await page.goto('/portal');
  await expect(page.locator('#portalLoginForm')).toBeVisible();
  await expect(page.locator('#portalLoginMessage')).toBeHidden();
  await expect(page.locator('#portalApp')).toBeHidden();
  for (const width of [1280, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 760 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.locator('#portalLoginForm button').press('Enter');
  await expect(page.locator('#portalLoginForm input[type=email]')).toBeFocused();
  expect(failures).toEqual([]);
});
