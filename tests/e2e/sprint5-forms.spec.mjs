import { test, expect } from '@playwright/test';
test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test('Agenda preserva o rascunho e permite nova tentativa sem rede', async ({page,context})=>{
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type=submit]').click();
  await page.locator('#account .io-account-grid').waitFor();
  await page.locator('nav [data-section=agenda]:visible').first().click();
  await page.locator('#agendaCreateButton').click();
  const form=page.locator('#agendaA3QuickForm');
  const title=form.locator('[name=title]');
  const save=form.locator('[type=submit]');
  await title.fill('Verificação de rascunho offline');
  await context.setOffline(true);
  for(let i=0;i<2;i++){
    const failed=page.waitForEvent('requestfailed',r=>r.url().endsWith('/api/agenda/events')&&r.method()==='POST');
    await save.click();
    await failed;
    await expect(form.locator('.io-save-error')).toBeVisible();
    await expect(save).toBeEnabled();
    await expect(title).toHaveValue('Verificação de rascunho offline');
  }
  page.once('dialog',d=>d.accept());
  await page.locator('#agenda-a3-quick [data-a3-close]').click();
  await expect(form).toBeHidden();
});

test('listas reais e recuperação de formulário sem gravar dados comerciais', async ({ page,context })=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type=submit]').click();
  await page.locator('#account .io-account-grid').waitFor();
  await page.locator('nav [data-section=serviceOperations]:visible').first().click();
  const tools=page.locator('#serviceExecutionList .io-list-tools');
  await expect(tools).toBeVisible();
  const next=tools.getByText('Próxima');
  if(await next.isVisible()){
    await next.click();
    await expect(tools).toContainText('Página 2');
  }
  await page.locator('#serviceExecutionList .io-sort').first().press('Enter');
  await expect(page.locator('#serviceExecutionList th[aria-sort=ascending]')).toHaveCount(1);
  await tools.locator('input').fill(crypto.randomUUID());
  await expect(tools).toContainText('Nenhum resultado');
  await tools.locator('input').clear();
  for(const width of [1440,1280,1024,768,390,360,640]){
    await page.setViewportSize({width,height:800});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({width:1280,height:800});
  await page.locator('nav [data-section=leads]:visible').first().click();
  await page.locator('[data-new-lead]:visible').first().click();
  const form=page.locator('#io-lead-form'),save=form.locator('[data-save-lead]');
  await context.setOffline(true);
  await save.click();
  await expect(form.locator('[aria-invalid=true]').first()).toBeFocused();
  await form.locator('[name=companyName]').fill('Verificação offline');
  await form.locator('[name=contactName]').fill('Verificação');
  const email=form.locator('[name=email]');
  await email.fill('incompleto');
  await email.press('Enter');
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid','true');
  await email.fill(process.env.E2E_USER_A_EMAIL);
  for(let i=0;i<2;i++){
    const failed=page.waitForEvent('requestfailed',r=>r.url().endsWith('/api/crm/leads')&&r.method()==='POST');
    await save.click();
    await failed;
    await expect(form.locator('.io-save-error')).toBeVisible();
    await expect(save).toBeEnabled();
    await expect(form.locator('[name=companyName]')).toHaveValue('Verificação offline');
  }
  page.once('dialog',d=>d.dismiss());
  await email.press('Escape');
  await expect(form).toBeVisible();
  page.once('dialog',d=>d.accept());
  await email.press('Escape');
  await expect(form).toBeHidden();
  expect(errors).toEqual([]);
});
