import { chromium } from 'playwright';
import fs from 'node:fs';
const base = process.env.APP_URL || 'http://127.0.0.1:3001';
fs.mkdirSync('docs/design/bugfix', { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto(base, { waitUntil: 'networkidle' });
const inspect = async width => {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.waitForTimeout(200);
  const data = await page.evaluate(() => {
    const rect = selector => { const el = document.querySelector(selector); const box = el?.getBoundingClientRect(); return box ? { x: box.x, y: box.y, width: box.width, height: box.height, bottom: box.bottom } : null; };
    const form = document.querySelector('#auth > form#login');
    const computed = getComputedStyle(form);
    const matched = [...document.styleSheets].flatMap(sheet => { try { return [...sheet.cssRules]; } catch { return []; } }).filter(rule => rule.selectorText?.includes('form#login') && rule.style?.alignSelf).map(rule => ({ selector: rule.selectorText, alignSelf: rule.style.alignSelf }));
    return { auth: rect('#auth'), form: rect('#auth > form#login'), brand: rect('.auth-brand'), copy: rect('.auth-copy'), scrollHeight: document.documentElement.scrollHeight, innerHeight: innerHeight, styles: { authDisplay: getComputedStyle(document.querySelector('#auth')).display, formDisplay: computed.display, gridRow: computed.gridRow, alignSelf: computed.alignSelf, margin: computed.margin, minHeight: computed.minHeight, height: computed.height, flex: computed.flex }, matched };
  });
  await page.screenshot({ path: `docs/design/bugfix/before-login-${width}.png`, fullPage: false });
  await page.screenshot({ path: `docs/design/bugfix/after-login-${width}.png`, fullPage: false });
  return { width, ...data };
};
console.log(JSON.stringify({ capturedAt: new Date().toISOString(), layouts: [await inspect(1440), await inspect(390)] }, null, 2));
await browser.close();
