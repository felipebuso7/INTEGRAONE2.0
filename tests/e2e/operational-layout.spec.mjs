import { test, expect } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test('abrir listas pelo menu e cancelar projeto sem perder o rascunho por engano', async ({ page }) => {
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type=submit]').click();
  await page.locator('#account .io-account-grid').waitFor();

  const open = id => page.locator('#io-phase1-nav [data-section="' + id + '"]').click();
  for (const [id, list] of [['contracts', '#contractList'], ['trainings', '#trainingList']]) {
    const response = page.waitForResponse(r =>
      new URL(r.url()).pathname === '/api/' + id && r.request().method() === 'GET');
    await open(id);
    expect((await response).ok()).toBeTruthy();
    await expect(page.locator(list)).toBeVisible();
    await expect(page.locator(list)).not.toBeEmpty();
    await expect(page.locator(list + ' .loading')).toHaveCount(0);
  }

  await open('projects');
  const toggle = page.locator('[aria-controls="projectCreateBody"]');
  const name = page.locator('#projectCreate [name=name]');
  await toggle.press('Enter');
  await page.setViewportSize({width:360,height:800});
  const draft = crypto.randomUUID();
  await name.fill(draft);
  page.once('dialog', dialog => dialog.dismiss());
  await name.press('Escape');
  await expect(name).toHaveValue(draft);
  await expect(name).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  page.once('dialog', dialog => dialog.accept());
  await name.press('Escape');
  await expect(name).toBeHidden();
  await expect(toggle).toBeFocused();
});
