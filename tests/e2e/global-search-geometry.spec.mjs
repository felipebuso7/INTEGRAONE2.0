import { test, expect } from '@playwright/test';

const email = process.env.E2E_USER_A_EMAIL;
const password = process.env.E2E_USER_A_PASSWORD;
if (!email || !password) throw new Error('Credenciais E2E reais ausentes: configure E2E_USER_A_EMAIL e E2E_USER_A_PASSWORD.');

test('busca global permanece ancorada à barra superior', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect.poll(() => page.url()).toContain('/dashboard');
  await expect(page.locator('#global-search')).toBeVisible({ timeout: 15000 });

  await page.locator('#global-search').fill('sds');
  const geometry = await page.evaluate(() => {
    const topbar = document.querySelector('body>header')?.getBoundingClientRect();
    const input = document.querySelector('#global-search')?.getBoundingClientRect();
    const palette = document.querySelector('#global-command-palette')?.getBoundingClientRect();
    const commandInput = document.querySelector('#global-command-palette .global-command-input');
    return {
      topbar,
      input,
      palette,
      commandInputDisplay: commandInput ? getComputedStyle(commandInput).display : 'missing',
      paletteHidden: document.querySelector('#global-command-palette')?.hasAttribute('hidden')
    };
  });

  expect(geometry.paletteHidden).toBe(false);
  expect(geometry.palette.y).toBeGreaterThanOrEqual(geometry.topbar.height);
  expect(geometry.palette.x).toBeGreaterThanOrEqual(geometry.input.x - 8);
  expect(geometry.palette.x + geometry.palette.width).toBeLessThanOrEqual(1440);
  expect(geometry.commandInputDisplay).toBe('none');
  await expect(page.getByText('Nenhum resultado encontrado.')).toBeVisible();
  await page.screenshot({ path: 'docs/design/geometry/after/global-search-1440.png', fullPage: true });

  await page.locator('#global-search').press('Escape');
  await expect(page.locator('#global-command-palette')).toBeHidden();
});
