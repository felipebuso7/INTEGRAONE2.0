import {test,expect} from '@playwright/test';
test.use({trace:'off',screenshot:'off',video:'off'});
test('Agenda semanal persistida em empresa de teste após reload e nova sessão',async({page})=>{
 test.setTimeout(90000);
 const login=async()=>{
  await page.goto('/');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type=submit]').click();
  await expect(page.locator('#account .io-account-grid')).toBeVisible();
  return {'x-integral-tenant-session':await page.evaluate(()=>sessionStorage.getItem('integralone.tenantSession'))};
 };
 let headers=await login();
 const get=async path=>{
  const res=await page.request.get('/api/'+path,{headers});
  expect(res.status(),path.split('/')[0]).toBe(200);
  return res.json();
 };
 const {user,organization}=await get('auth/session');
 expect(organization.name).toMatch(/\bE2E\b/i);
 const t=Date.now()+864000000;
 const iso=delta=>new Date(t+delta).toISOString();
 const res=await page.request.post('/api/agenda/events',{headers,data:{
  title:'E2E validação semanal '+t,eventType:'meeting',periodicity:'weekly',
  startsAt:iso(0),endsAt:iso(1200000),responsibleUserId:user.id,recurrenceUntil:iso(8*86400000)
 }});
 expect(res.status()).toBe(201);
 const {event}=await res.json();
 expect(event.organization_id).toBe(organization.id);
 const check=async()=>{
  const r=await get('agenda/events/'+event.id);
  expect(r.event.periodicity).toBe('weekly');
  expect(r.event.occurrences.length).toBe(2);
  expect(r.event.organization_id).toBe(organization.id);
 };
 await page.reload();
 await expect(page.locator('#account .io-account-grid')).toBeVisible();
 await check();
 await page.locator('.io-phase1-user-trigger').click();
 await page.locator('[data-user-logout]').click();
 await expect(page.locator('#io-login-email')).toBeVisible();
 headers=await login();
 await check();
});
