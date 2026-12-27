import { test, expect } from '@playwright/test';

test.use({ trace:'off', screenshot:'off', video:'off' });
test('Segurança e auditoria consulta filtros reais e protege outra empresa',async ({page})=>{
  const { E2E_USER_A_EMAIL: email, E2E_USER_A_PASSWORD: password }=process.env;
  if(!email||!password)throw new Error('Conta administrativa de homologação ausente');
  const consoleErrors=[];
  page.on('pageerror',error=>consoleErrors.push(error.message));
  await page.goto('/');
  await page.locator('#io-login-email').fill(email);
  await page.locator('#io-login-password').fill(password);
  await page.locator('#login button[type=submit]').click();
  const nav=page.locator('nav [data-section="auditAdmin"]:visible').first();
  await nav.waitFor();
  const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/audit');
  await nav.click();
  expect((await response).status()).toBe(200);
  const view=page.locator('#auditAdmin .security-audit');
  await expect(view.getByRole('status')).not.toHaveText('Carregando eventos…');
  const tenantSession=await page.evaluate(()=>sessionStorage.getItem('integralone.tenantSession'));
  const denied=await page.request.get('/api/audit?organization='+globalThis.crypto.randomUUID(),{
    headers: tenantSession?{'x-integral-tenant-session':tenantSession}:{}
  });
  expect(denied.status()).toBe(403);
  const details=view.getByRole('button',{name:/Ver detalhe de/}).first();
  await expect(details).toBeVisible();
  await details.click();
  const dialog=view.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('details[open]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  const empty=page.waitForResponse(r=>new URL(r.url()).searchParams.get('search')==='ausente-na-validacao-2026');
  await view.getByLabel('Buscar no histórico').fill('ausente-na-validacao-2026');
  await view.getByRole('button',{name:'Aplicar',exact:true}).click();
  const filtered=await empty;
  expect(filtered.status()).toBe(200);
  expect((await filtered.json()).total).toBe(0);
  await expect(view.getByRole('status')).toContainText('Nenhum evento');
  for(const width of [1280,768,390,360]){
    await page.setViewportSize({width,height:850});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  }
  expect(consoleErrors).toEqual([]);
});
