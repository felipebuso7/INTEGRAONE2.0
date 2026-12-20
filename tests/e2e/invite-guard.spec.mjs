import { test, expect } from '@playwright/test';
test('Convite sem token não habilita alteração nem retém o fragmento', async ({page})=>{
  await page.goto('/#type=invite');
  const dialog=page.getByRole('dialog',{name:'Definir senha'});
  await expect(dialog).toContainText('Link inválido');
  expect(new URL(page.url()).hash).toBe('');
  await expect(dialog.locator('input')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#io-login-email')).toBeVisible();
});
