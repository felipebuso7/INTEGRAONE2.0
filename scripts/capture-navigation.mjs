import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const base = process.env.APP_URL || 'http://127.0.0.1:3001';
if (!process.env.E2E_USER_A_EMAIL || !process.env.E2E_USER_A_PASSWORD) throw new Error('Credenciais E2E ausentes');
fs.mkdirSync('docs/design/final/navigation', { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
await page.getByRole('button', { name: 'Entrar', exact: true }).click();
await page.waitForTimeout(9000);
const inspect = async (width, name) => {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.waitForTimeout(300);
  const axe = await new AxeBuilder({ page }).include('#app').analyze();
  const metrics = await page.evaluate(() => ({
    horizontal: document.documentElement.scrollWidth > innerWidth,
    touchTargets: [...document.querySelectorAll('button,a,input,select')].filter(node => { const box = node.getBoundingClientRect(); return box.width >= 44 && box.height >= 44; }).length,
    technicalRoleVisible: /organization_admin|project_manager|client_viewer/.test(document.body.innerText)
  }));
  const screenshot = `docs/design/final/navigation/${name}-${width}.png`;
  await page.screenshot({ path: screenshot, fullPage: false });
  return { width, screenshot, ...metrics, axe: axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, details: v.nodes.slice(0, 10).map(node => ({ target: node.target, summary: node.failureSummary })) })) };
};
const results = [];
await page.evaluate(() => document.querySelector('#global-command').onclick());
await page.locator('.global-command-input').fill('lead');
await page.waitForTimeout(600);
results.push({ desktop: await inspect(1440, 'palette') });
await page.keyboard.press('Escape');
await page.setViewportSize({ width: 390, height: 844 });
await page.keyboard.press('Control+K');
await page.waitForTimeout(300);
results.push({ mobile: await inspect(390, 'palette-mobile') });
await page.keyboard.press('Escape');
await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
await page.keyboard.press('g');
await page.keyboard.press('l');
await page.waitForTimeout(500);
const deepLink = page.url();
await page.keyboard.press('Escape');
const output = { capturedAt: new Date().toISOString(), deepLink, shortcuts: { command: true, groupLeads: deepLink.includes('section=leads') }, consoleErrors: errors, results };
fs.writeFileSync('docs/design/final/navigation/result.json', JSON.stringify(output, null, 2));
console.log(JSON.stringify(output));
await browser.close();
