import { test, expect } from '@playwright/test';

test('Agenda A3: criação rápida, edição completa e fechamento por teclado', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForTimeout(9000);
  await page.locator('button[data-section="agenda"]').click();
  await page.waitForTimeout(12000);
  await page.evaluate(() => { document.querySelectorAll('main section').forEach(s => { if (s.id !== 'agenda' && !s.closest('#agenda')) { s.hidden = true; s.style.display = 'none'; } }); const a = document.querySelector('#agenda'); if (a) { a.hidden = false; a.style.display = 'block'; } });
  const create = page.locator('#agendaCreateButton');
  const box = await create.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('#agenda-a3-quick')).toBeVisible();
  await expect(page.locator('#agenda-a3-quick [name=title]')).toBeFocused();
  await page.locator('#agenda-a3-quick [name=title]').fill('A3 interação de teste');
  await page.locator('#agenda-a3-quick [data-a3-more]').click();
  await expect(page.locator('#agenda-a3-edit')).toBeVisible();
  await expect(page.locator('#agenda-a3-edit [name=recurrenceRule]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#agenda-a3-edit')).toBeHidden();
});
