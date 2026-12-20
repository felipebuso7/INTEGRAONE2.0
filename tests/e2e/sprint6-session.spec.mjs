import {test,expect} from '@playwright/test';
test.use({trace:'off',screenshot:'off',video:'off'});
test('troca A/B/A em ambientes E2E autorizados e recarga',async({page})=>{
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type=submit]').click();
  await page.locator('#account .io-account-grid').waitFor();
  const session = await page.evaluate(()=>sessionStorage.getItem('integralone.tenantSession'));
  expect(Boolean(session)).toBe(true);
  const headers={'x-integral-tenant-session':session};
  const current=async()=>{
    const res=await page.request.get('/api/auth/session',{headers});
    expect(res.status()).toBe(200);
    return (await res.json()).organization.id;
  };
  const first=await current();
  const {organizations}=await (await page.request.get('/api/organizations',{headers})).json();
  const e2e=organizations.filter(o=>/\bE2E\b/i.test(o.name));
  expect(e2e.some(o=>o.id===first)).toBe(true);
  const second=e2e.find(o=>o.id!==first)?.id;
  expect(Boolean(second),'Falta um segundo ambiente E2E autorizado').toBe(true);
  const change=async organizationId=>page.request.post('/api/organizations/active',{headers,data:{organizationId}});
  const denied=await change(crypto.randomUUID());
  expect(denied.status()).toBe(403);
  expect((await current())===first).toBe(true);
  const res=await change(second);
  try {
    if(!res.ok())expect((await current())===first,'preservar contexto ao falhar').toBe(true);
    const body=await res.json();
    const missingRpc=body.error?.message==='Troca de ambiente indisponível. O banco precisa ser atualizado.';
    expect(res.status(),missingRpc?'RPC switch_integral_tenant indisponível':'troca autorizada').toBe(200);
    expect(body.ok).toBe(true);
    expect(body.organizationId===second).toBe(true);
    await page.reload();
    await page.locator('#account .io-account-grid').waitFor();
    expect((await current())===second).toBe(true);
  } finally {
    if(res.ok()||(await current())!==first)expect((await change(first)).status()).toBe(200);
  }
  expect((await current())===first).toBe(true);
});
