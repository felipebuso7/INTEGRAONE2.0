import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.use({trace:'off',screenshot:'off',video:'off'});
test('ISO · módulos autenticados, teclado, acessibilidade e larguras',async({page})=>{
 const failures=[];
 page.on('pageerror',e=>failures.push(e.name));
 page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+new URL(r.url()).pathname.replace(/[a-f0-9-]{32,}/gi,'id'))});
 page.on('console',m=>{if(m.type()==='error')failures.push('console')});
 await page.goto('/');
 await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
 await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
 await page.locator('#login button[type=submit]').click();
 await page.locator('#account .io-account-grid').waitFor();
 for(const [id,list] of Object.entries({account:'.io-account-grid',standards:'#standardList',implementations:'#implementationList',documents:'#documentsList',agenda:'#agendaMiniCalendar'})){
   await page.setViewportSize({width:1440,height:900});
   if(id!=='account')await page.locator('nav [data-section='+id+']:visible').first().press('Enter');
   await page.locator('#'+id+' '+list).first().waitFor();
   await page.waitForLoadState('networkidle');
   const area=page.locator('#'+id);
   if(id==='standards'){
     const company=area.getByRole('button',{name:'Modelos da empresa',exact:true});
     if(await company.isVisible()) await company.click();
   }
   if(['standards','documents','implementations'].includes(id)){
     await expect(area.locator(list)).not.toContainText('Carregando');
     const start=area.locator('[data-iso-create]');
     await start.press('Enter');
     const form=area.locator('[data-iso-panel] form').first();
     await expect(form).toBeVisible();
     await page.keyboard.press('Escape');
     await expect(start).toBeFocused();
     await expect(form).toBeHidden();
   }
   if(id==='standards'){
     const search=area.locator('#standard-search');
     const result=page.waitForResponse(r=>r.url().includes('/api/standards?search=20000'));
     await search.fill('20000');
     const res=await result;
     expect(res.ok()).toBe(true);
     console.log('Modelos ISO 20000-1 encontrados',(await res.json()).standards.filter(s=>/20000[- ]1/.test(s.code+' '+s.name)).length);
     const company=area.getByRole('button',{name:'Modelos da empresa',exact:true});
     if(!await search.isVisible()&&await company.isVisible()) await company.click();
     await search.clear();
     await expect(area.locator(list)).not.toContainText('Carregando');
     await page.waitForLoadState('networkidle');
   }
   for(const width of [1440,1280,1024,768,390,360,640]){
     await page.setViewportSize({width,height:width===640?400:800});
     if(id==='agenda'){
       await expect(area.locator('#agendaBoard')).not.toContainText('Carregando');
       await expect(area.locator('#agendaBoard .error')).toHaveCount(0);
       const mobile=width<=900;
       if(mobile)await area.locator('#agendaMobileSidebarButton').click();
       await expect(area.locator('#agendaMiniCalendar tbody button').first()).toBeVisible();
       if(mobile){await page.keyboard.press('Escape');await expect(area.locator('#agendaMobileSidebarButton')).toBeFocused()}
     }
     if(width===1280)await page.screenshot({path:'tmp/iso-review-'+id+'.png'});
     await expect.soft.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),{message:id+' '+width,timeout:1200}).toBeLessThanOrEqual(1);
   }
   const axe=await new AxeBuilder({page}).include('#'+id).analyze();
   const issues=axe.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id+' '+v.nodes.length+' '+v.nodes[0].target.join(' '));
   console.log(id,issues);
   expect.soft(issues).toEqual([]);
 }
 expect(failures).toEqual([]);
});