import { test, expect } from '@playwright/test';

test.use({trace:'off',screenshot:'off',video:'off'});
test('contrato central, ativação e execução persistida e isolada A/B', async ({browser,baseURL})=>{
  const required=['CENTRAL','A','B'].flatMap(side=>[
    'EMAIL','PASSWORD','ORG_ID',...(side==='CENTRAL'?[]:['CONTRACT_ID','ITEM_ID'])
  ].map(key=>'E2E_D03_'+side+'_'+key));
  expect(required.filter(key=>!process.env[key]),'Use apenas as contas e contratos descartáveis do QA D03.').toEqual([]);
  expect(new URL(baseURL).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  const get=(side,key)=>process.env['E2E_D03_'+side+'_'+key];
  const createSession=async side=>{
    const context=await browser.newContext({baseURL});
    const page=await context.newPage();
    sessions.push(context);
    await page.goto(baseURL);
    await page.locator('#io-login-email').fill(get(side,'EMAIL'));
    await page.locator('#io-login-password').fill(get(side,'PASSWORD'));
    await page.locator('#login button[type=submit]').click();
    await expect(page.locator('#app')).toBeVisible();
    const sid=await page.evaluate(()=>sessionStorage.getItem('integralone.tenantSession'));
    expect(sid).toBeTruthy();
    const headers={'x-integral-tenant-session':sid};
    const active=await page.request.post('/api/organizations/active',{headers,data:{organizationId:get(side,'ORG_ID')}});
    expect(active.ok()).toBeTruthy();
    return {page,headers};
  };
  const sessions=[];
  try {
    const central=await createSession('CENTRAL');
    const executions={};
    await central.page.getByRole('button',{name:'Contratos',exact:true}).click();
    for(const side of ['A','B']){
      const root='/api/contracts/'+get(side,'CONTRACT_ID');
      const activate=root+'/items/'+get(side,'ITEM_ID')+'/activate';
      const response=await central.page.request.post(activate,{headers:central.headers});
      expect([200,201]).toContain(response.status());
      const {activation}=await response.json();
      expect(activation.environment_id).toBe(get(side,'ORG_ID'));
      executions[side]=activation.execution_id;
      const retry=await central.page.request.post(activate,{headers:central.headers});
      expect(retry.status()).toBe(200);
      expect((await retry.json()).activation.execution_id).toBe(executions[side]);
      const persisted=await central.page.request.get(root+'/activations',{headers:central.headers});
      expect(persisted.status()).toBe(200);
      expect((await persisted.json()).activations.filter(row=>row.itemId===get(side,'ITEM_ID'))).toHaveLength(1);
      const details=await central.page.request.get(root,{headers:central.headers});
      expect(details.ok()).toBeTruthy();
      const {contract}=await details.json();
      await central.page.locator('#contractSearch').fill(contract.contract_number);
      await central.page.locator('[data-contract-open="'+get(side,'CONTRACT_ID')+'"]').click();
      await expect(central.page.locator('#contractDetail')).toContainText('Execução no ambiente do cliente');
      await expect(central.page.locator('#contractDetail')).toContainText('Boletim mensal');
    }
    expect(executions.A).not.toBe(executions.B);
    for(const [side,other] of [['A','B'],['B','A']]){
      const {page,headers}=await createSession(side);
      const route='/api/service-executions/'+executions[side];
      expect((await page.request.get(route,{headers})).status()).toBe(200);
      await page.reload();
      await expect(page.locator('#app')).toBeVisible();
      expect((await page.request.get(route,{headers})).status()).toBe(200);
      expect([403,404]).toContain((await page.request.get('/api/service-executions/'+executions[other],{headers})).status());
      expect([403,404]).toContain((await page.request.get('/api/contracts/'+get(side,'CONTRACT_ID'),{headers})).status());
    }
  } finally { await Promise.all(sessions.map(context=>context.close())); }
});
