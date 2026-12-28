import { test, expect } from '@playwright/test';

test.use({trace:'off',screenshot:'off',video:'off'});
test('fundação · CNPJ, retry e isolamento após nova sessão', async ({page,browser,baseURL})=>{
 const login=async(target,side)=>{
   await target.goto(baseURL);
   await target.locator('#io-login-email').fill(process.env['E2E_USER_'+side+'_EMAIL']);
   await target.locator('#io-login-password').fill(process.env['E2E_USER_'+side+'_PASSWORD']);
   await target.locator('#login button[type=submit]').click();
   await target.getByRole('button',{name:'Leads',exact:true}).waitFor();
 };
 const headers=async target=>({'x-integral-tenant-session':await target.evaluate(()=>sessionStorage.getItem('integralone.tenantSession'))});
 await login(page,'A');
 const tag=Date.now().toString().slice(-8);
 const base=tag+'0001';
 let cnpj=base;
 for(let n=12;n<=13;n++){
   let sum=0;
   for(let i=0;i<n;i++)sum+=Number(cnpj[i])*((n-1-i)%8+2);
   cnpj+=sum%11<2?'0':String(11-sum%11);
 }
 const create=await page.request.post('/api/crm/leads',{headers:await headers(page),data:{companyName:'QA Fundação '+tag,contactName:'Contato QA'}});
 expect(create.ok()).toBe(true);
 const {lead}=await create.json();
 const path='/api/crm/leads/'+lead.id+'/conversion';
 const payload={legalName:'QA Fundação '+tag,taxId:cnpj};
 const start=await page.request.post(path+'/start',{headers:await headers(page),data:payload});
 expect(start.status()).toBe(200);
 const first=await start.json();
 expect(first.environment?.cnpj).toBe(cnpj);
 expect(first.environment?.environment_id).not.toBe(first.customer.organization_id);
 expect(first.environment?.customer_id).toBe(first.customer.id);
 await page.reload();
 await page.getByRole('button',{name:'Leads',exact:true}).waitFor();
 const reloaded=await page.request.get(path,{headers:await headers(page)});
 expect((await reloaded.json()).environment.environment_id).toBe(first.environment.environment_id);
 const fresh=await browser.newContext({baseURL});
 const foreign=await browser.newContext({baseURL});
 try{
   const next=await fresh.newPage();await login(next,'A');
   const retry=await next.request.post(path+'/start',{headers:await headers(next),data:payload});
   expect((await retry.json()).environment.id).toBe(first.environment.id);
   const outsider=await foreign.newPage();await login(outsider,'B');
   expect([403,404]).toContain((await outsider.request.get(path,{headers:await headers(outsider)})).status());
 }finally{await fresh.close();await foreign.close();}
});
