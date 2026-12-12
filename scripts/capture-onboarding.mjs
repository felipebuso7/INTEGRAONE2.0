import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const base = process.env.APP_URL || 'http://127.0.0.1:3001';
if (!process.env.E2E_USER_A_EMAIL || !process.env.E2E_USER_A_PASSWORD) throw new Error('Credenciais E2E ausentes');
fs.mkdirSync('docs/design/onboarding', { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
await page.getByRole('button', { name: 'Entrar', exact: true }).click();
await page.waitForTimeout(3500);
const inspect = async (width, name) => {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.waitForTimeout(400);
  const axe = await new AxeBuilder({ page }).include('#app').analyze();
  const metrics = await page.evaluate(() => ({
    welcome: Boolean(document.querySelector('#io-welcome:not([hidden])')),
    helpButton: Boolean(document.querySelector('.io-help-button')),
    horizontal: document.documentElement.scrollWidth > innerWidth,
    emptyGuidance: document.querySelectorAll('.io-guided-empty,.io-empty').length,
    minTouchTarget: Math.min(...[...document.querySelectorAll('button,a,input,select')].map(node => { const box = node.getBoundingClientRect(); return Math.min(box.width, box.height); }).filter(value => value > 0))
  }));
  const screenshot = `docs/design/onboarding/${name}-${width}.png`;
  await page.screenshot({ path: screenshot, fullPage: false });
  return { width, screenshot, ...metrics, axe: axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })) };
};
const result = { capturedAt: new Date().toISOString(), results: [] };
result.results.push(await inspect(1440, 'welcome'));
await page.locator('.io-help-button').first().click();
await page.waitForTimeout(250);
result.helpVisible = await page.locator('#io-help-sheet:not([hidden])').count() > 0;
await page.screenshot({ path: 'docs/design/onboarding/help-1440.png' });
await page.keyboard.press('Escape');
await page.goto(`${base}/ajuda`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1800);
result.helpCenterVisible = await page.locator('#io-help-sheet:not([hidden])').count() > 0;
await page.screenshot({ path: 'docs/design/onboarding/help-center-1440.png' });
result.results.push(await inspect(390, 'welcome-mobile'));
result.progressEndpoint = await page.evaluate(async () => { const response = await fetch('/api/onboarding/progress'); return { status: response.status, body: await response.json().catch(() => ({})) }; });
result.consoleErrors = consoleErrors;
fs.writeFileSync('docs/design/onboarding/result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
await browser.close();
