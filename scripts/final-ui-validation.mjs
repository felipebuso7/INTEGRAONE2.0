import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = 'http://localhost:3000';
const output = 'docs/design/final';
const viewports = [[1440, 900], [1024, 768], [768, 1024], [390, 844]];
const sections = ['account', 'leads', 'customers', 'contracts', 'lpu', 'serviceOperations', 'projects', 'agenda', 'documents', 'training', 'allocations', 'measurements', 'standards', 'implementations', 'organization', 'members', 'roles', 'branding', 'security', 'auditAdmin'];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const report = { screenshots: [], checks: [], keyboard: [], accessibility: [], contrast: [] };

function record(kind, viewport, section, name, passed, detail = '') {
  report[kind].push({ viewport, section, name, passed, detail });
}

for (const [width, height] of viewports) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.screenshot({ path: `${output}/login-${width}.png`, fullPage: false });
  report.screenshots.push(`login-${width}.png`);
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  const loginResponse = page.waitForResponse(response => response.url().includes('/api/auth/login') && response.request().method() === 'POST');
  await page.locator('#login button[type="submit"]').click();
  await loginResponse;
  await page.waitForSelector('.io-phase1-nav button[data-section="account"]', { timeout: 30000 });
  await page.waitForTimeout(5000);

  if (width <= 768) {
    await page.locator('.io-phase1-mobile-toggle').click();
    record('checks', `${width}x${height}`, 'shell', 'sidebar mobile abre', await page.locator('.io-phase1-sidebar[data-open="true"]').count() === 1);
    await page.keyboard.press('Escape');
  }

  for (const section of sections) {
    const nav = page.locator(`.io-phase1-nav button[data-section="${section}"]`);
    if (await nav.count() === 0 || !(await nav.first().isVisible().catch(() => false))) continue;
    await page.evaluate(id => window.ioShowSection?.(id), section);
    await page.waitForTimeout(section === 'account' ? 5500 : 900);
    await page.screenshot({ path: `${output}/${section}-${width}.png`, fullPage: false });
    report.screenshots.push(`${section}-${width}.png`);
    const metrics = await page.evaluate(() => {
      const visible = [...document.querySelectorAll('body *')].filter(el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0; });
      const clipped = visible.filter(el => { let parent=el.parentElement, scrollable=false; while(parent){ if(['auto','scroll'].includes(getComputedStyle(parent).overflowX)){scrollable=true;break;} parent=parent.parentElement; } if (el.closest('[aria-hidden="true"]') || scrollable) return false; const r = el.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).slice(0, 5).map(el => `${el.tagName}.${el.className}`);
      const smallTargets = [...document.querySelectorAll('button,a,input,select,textarea')].filter(el => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44); }).slice(0, 12).map(el => `${el.tagName}#${el.id || ''}.${el.className}`);
      return { overflow: document.documentElement.scrollWidth > innerWidth + 1, clipped, smallTargets };
    });
    record('checks', `${width}x${height}`, section, 'sem overflow horizontal', !metrics.overflow, metrics.overflow ? 'scrollWidth maior que viewport' : '');
    record('checks', `${width}x${height}`, section, 'sem clipping', metrics.clipped.length === 0, metrics.clipped.join(', '));
    record('checks', `${width}x${height}`, section, 'alvos >= 44px', metrics.smallTargets.length === 0, metrics.smallTargets.join(', '));

    const semantic = await page.evaluate(() => {
      const visible = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0; };
      const unlabeled = [...document.querySelectorAll('input,select,textarea')].filter(el => visible(el) && el.type !== 'hidden' && !el.labels?.length && !el.getAttribute('aria-label')).map(el => el.id || el.name || el.tagName);
      const unnamed = [...document.querySelectorAll('button,a')].filter(el => visible(el) && !(el.textContent || '').trim() && !el.getAttribute('aria-label') && !el.getAttribute('title') && !el.querySelector('img[alt]')).map(el => el.outerHTML.slice(0, 100));
      const badImages = [...document.images].filter(el => visible(el) && !el.alt).map(el => el.src);
      return { unlabeled, unnamed, badImages };
    });
    record('accessibility', `${width}x${height}`, section, 'campos rotulados', semantic.unlabeled.length === 0, semantic.unlabeled.join(', '));
    record('accessibility', `${width}x${height}`, section, 'controles nomeados', semantic.unnamed.length === 0, semantic.unnamed.join(', '));
    record('accessibility', `${width}x${height}`, section, 'imagens com alt', semantic.badImages.length === 0, semantic.badImages.join(', '));
    const contrast = await page.evaluate(() => {
      const parse = value => { const m = value.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
      const lum = rgb => { const c = rgb.slice(0,3).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
      const ratio = (a,b) => { const l1=lum(a), l2=lum(b); return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05); };
      const samples = [...document.querySelectorAll('h1,h2,h3,p,label,button,a,th,td')].filter(el => { const s=getComputedStyle(el); return s.display!=='none' && s.visibility!=='hidden' && (el.textContent||'').trim() && el.getBoundingClientRect().width>0; }).slice(0,80);
      const failures=[]; for(const el of samples){ const s=getComputedStyle(el); const fg=parse(s.color); let parent=el; let bg=null; while(parent && !bg){const parsed=parse(getComputedStyle(parent).backgroundColor); if(parsed && parsed[3]>.05) bg=parsed; parent=parent.parentElement;} if(fg&&bg&&ratio(fg,bg)<4.5) failures.push({tag:el.tagName,text:(el.textContent||'').trim().slice(0,28),ratio:Number(ratio(fg,bg).toFixed(2))}); }
      return failures;
    });
    record('contrast', `${width}x${height}`, section, 'contraste texto >= 4.5:1', contrast.length === 0, JSON.stringify(contrast.slice(0, 5)));
  }

  const tabResults = [];
  for (let i = 0; i < 28; i++) {
    await page.keyboard.press('Tab');
    const item = await page.evaluate(() => { const active = document.activeElement; if (!active || active === document.body) return null; const style = getComputedStyle(active); const rect = active.getBoundingClientRect(); return { tag: active.tagName, id: active.id, text: (active.textContent || '').trim().slice(0, 30), focusVisible: style.outlineStyle !== 'none' && style.outlineWidth !== '0px', inViewport: rect.bottom >= 0 && rect.top <= innerHeight }; });
    if (item) tabResults.push(item);
  }
  report.keyboard.push({ viewport: `${width}x${height}`, focusable: tabResults.length, focusWithoutStyle: tabResults.filter(item => !item.focusVisible).slice(0, 5), outsideViewport: tabResults.filter(item => !item.inViewport).slice(0, 5) });
  await page.close();
}

await browser.close();
await writeFile(`${output}/validation.json`, JSON.stringify(report, null, 2));
const failed = [...report.checks, ...report.accessibility].filter(item => !item.passed);
console.log(JSON.stringify({ screenshots: report.screenshots.length, failedChecks: failed.length, failed: failed.slice(0, 20), keyboard: report.keyboard }, null, 2));
