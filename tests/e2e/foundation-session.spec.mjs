import { test, expect } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test('sessão real, menu, recarga e nova entrada sem gravações comerciais', async ({ page }) => {
  const { E2E_USER_A_EMAIL: email, E2E_USER_A_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error('Identidade A de homologação ausente');
  const errors = [];
  let journeys = 0;
  let sessions = 0;
  page.on('pageerror', e => errors.push(e.name));
  page.on('console', msg => { if (msg.type() === 'error') errors.push('console'); });
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (path === '/api/auth/session') sessions++;
    if (path === '/api/service-executions') journeys++;
    if (response.status() >= 400) errors.push(response.status() + ' ' + path);
  });
  const ready = async () => {
    await expect(page.locator('nav[data-shell-state=ready]')).toBeAttached();
    await expect(page.locator('#account')).toBeVisible();
    await expect(page.locator('#account .io-account-grid')).toBeVisible();
    await expect(page.locator('#account [data-retry-account]')).toHaveCount(0);
    expect(errors).toEqual([]);
  };
  const login = async () => {
    await page.locator('#io-login-email').fill(email);
    await page.locator('#io-login-password').fill(password);
    await page.locator('#login button[type=submit]').click();
    await ready();
  };
  const logout = async () => {
    await page.locator('.io-phase1-user-trigger').click();
    await page.locator('[data-user-logout]').click();
    await expect(page.locator('#io-login-email')).toBeVisible();
  };
  await page.goto('/');
  await login();
  await page.reload();
  await ready();
  expect(sessions).toBe(2);
  expect(journeys).toBe(0);
  const sidebar = page.locator('.io-phase1-sidebar');
  const toggle = page.locator('.io-phase1-mobile-toggle');
  for (const width of [1440, 1280, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(sidebar).toHaveAttribute('aria-hidden', String(width <= 800));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await toggle.press('Enter');
  await expect(sidebar).toHaveAttribute('aria-hidden', 'false');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await sidebar.locator('[data-section=leads]').click();
  await expect(page.locator('#leads')).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sidebar).toHaveAttribute('aria-hidden','false');
  for (const key of ['agenda', 'documents', 'implementations', 'projects', 'serviceOperations', 'account']) {
    const summary = key === 'serviceOperations' && page.waitForResponse(r => new URL(r.url()).pathname === '/api/service-executions');
    await sidebar.locator('[data-section=' + key + ']').click();
    await expect(page.locator('#' + key)).toBeVisible();
    if (key === 'agenda') {
      await expect(page.locator('#agendaBoard')).toBeVisible();
      await expect(page.locator('#agendaBoard .loading')).toHaveCount(0);
    } else {
      await expect(page.locator('#agenda')).toBeHidden();
    }
    if (summary) {
      const response = await summary;
      expect(response.ok()).toBe(true);
      const { executions } = await response.json();
      expect(Array.isArray(executions)).toBe(true);
      if (!executions.length) {
        await expect(page.locator('#serviceExecutionList [role=status]')).toContainText('Nenhuma jornada');
        await expect(page.locator('[data-execution-open]')).toHaveCount(0);
        await page.waitForLoadState('networkidle');
        continue;
      }
      expect(executions.length).toBeGreaterThan(0);
      const first = executions[0];
      await expect(page.locator('[data-execution-open]').first()).toBeVisible();
      const detail = page.waitForResponse(r => new URL(r.url()).pathname === '/api/service-executions/' + first.id);
      await page.locator('[data-execution-open]').first().click();
      expect((await (await detail).json()).execution.progress).toBe(first.progress);
    }
    await page.waitForLoadState('networkidle');
  }
  await logout();
  await login();
  await logout();
  expect(sessions).toBe(3);
  expect(journeys).toBe(1);
  expect(errors).toEqual([]);
});
