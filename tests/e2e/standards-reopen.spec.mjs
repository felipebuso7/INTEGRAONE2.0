import {test,expect} from '@playwright/test';
test.use({trace:'off',screenshot:'off',video:'off'});
test('Normas · reabrir o modelo preserva edição e versionamento',async({page})=>{
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type=submit]').click();
  await page.locator('#account .io-account-grid').waitFor();
  const p=page;
  await p.click('nav [data-section=standards]:visible')
  const companyModels=p.getByRole('button',{name:'Modelos da empresa',exact:true})
  if(await companyModels.isVisible())await companyModels.click()
  const row=p.locator('tr').filter({hasText:'Organização'}).locator('[data-standard-open]').first()
  await row.click()
  const edit=p.locator('[aria-controls=standardMetaEdit]')
  await edit.click()
  await p.locator('#standardMetaEdit [data-standard-create-version]').waitFor()
  await expect(p.locator('#standardMetaEdit label')).toHaveCount(6)
  await edit.click()
  await p.click('#standardBack')
  await row.click()
  await edit.click()
  await p.locator('#standardMetaEdit [data-standard-create-version]').waitFor()
  await expect(p.locator('#standardMetaEdit [data-standard-create-version]')).toHaveCount(1)
  await p.reload()
  await p.locator('#account .io-account-grid').waitFor()
  await p.click('nav [data-section=standards]:visible')
  const companyModelsAfterReload=p.getByRole('button',{name:'Modelos da empresa',exact:true})
  if(await companyModelsAfterReload.isVisible())await companyModelsAfterReload.click()
  await row.click()
  await expect(edit).toBeVisible()
})
