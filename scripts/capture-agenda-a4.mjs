import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const base = process.env.APP_URL || 'http://127.0.0.1:3001';
if (!process.env.E2E_USER_A_EMAIL || !process.env.E2E_USER_A_PASSWORD) throw new Error('Credenciais E2E ausentes');
const out = 'docs/design/final/agenda';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: out } });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
await page.getByRole('button', { name: 'Entrar', exact: true }).click();
await page.waitForTimeout(7500);
await page.locator('button[data-section="agenda"]').click();
const force = async () => page.evaluate(() => { document.querySelectorAll('main section').forEach(s => { if (s.id !== 'agenda' && !s.closest('#agenda')) { s.hidden = true; s.style.display = 'none'; } }); const a = document.querySelector('#agenda'); if (a) { a.hidden = false; a.style.display = 'block'; } });
for (let i = 0; i < 8; i += 1) { await page.waitForTimeout(500); await force(); }
await page.waitForTimeout(3000);
const views = ['day', 'week', 'month', 'year', 'list'];
const widths = [1440, 1024, 768, 390];
const results = { views: [], widths: {}, shortcuts: {}, axe: [], consoleErrors };
for (const width of widths) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await force();
  const viewsForWidth = width < 600 ? [...views, 'three'] : views;
  for (const current of viewsForWidth) {
    await page.locator('#agendaViewSelect').selectOption(current).catch(() => {});
    await force();
    await page.waitForTimeout(1400);
    await force();
    const path = `${out}/${current}-${width}.png`;
    await page.screenshot({ path, fullPage: false });
    const metric = await page.evaluate(() => ({ horizontal: document.documentElement.scrollWidth > window.innerWidth, agenda: !document.querySelector('#agenda')?.hidden, touchTargets: [...document.querySelectorAll('#agenda button')].filter(x => { const r = x.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }).length }));
    results.views.push({ view: current, width, screenshot: path, ...metric });
    const axe = await new AxeBuilder({ page }).include('#agenda').analyze();
    results.axe.push({ view: current, width, violations: axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })) });
  }
  if (width < 600) {
    await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
    await page.keyboard.press('Shift+?');
    results.shortcuts.help = await page.locator('#agenda-a4-help').isVisible().catch(() => false);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
    await page.keyboard.press('/');
    results.shortcuts.searchFocused = await page.locator('#agendaSearch').evaluate(x => document.activeElement === x).catch(() => false);
    await page.locator('#agendaA4SettingsButton').click().catch(() => {});
    results.shortcuts.settings = await page.locator('#agenda-a4-settings').isVisible().catch(() => false);
    await page.keyboard.press('Escape');
    results.shortcuts.fab = await page.locator('#agenda-a4-fab').isVisible().catch(() => false);
  }
}
results.overflowFree = results.views.every(item => item.horizontal === false);
fs.writeFileSync(`${out}/result.json`, JSON.stringify(results, null, 2));
await browser.close();
console.log(JSON.stringify(results));
