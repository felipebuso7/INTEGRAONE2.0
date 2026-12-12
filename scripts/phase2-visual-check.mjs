import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const output = 'docs/design/after-fase2';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', message => { if (message.type() === 'error' && !message.text().includes('401')) errors.push(message.text()); });

await page.goto('http://localhost:3000/dashboard');
await page.waitForTimeout(1200);
for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${output}/login-${width}.png`, fullPage: false });
}

await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
const loginResponse = page.waitForResponse(response => response.url().includes('/api/auth/login') && response.request().method() === 'POST');
await page.locator('#login button[type="submit"]').click();
await loginResponse;
await page.waitForTimeout(1500);
await page.reload();
await page.waitForSelector('.io-phase1-nav button[data-section="leads"]', { timeout: 20000 });
await page.waitForFunction(() => document.querySelector('#app')?.style.display === 'block' && document.querySelector('#account')?.hidden === false && getComputedStyle(document.querySelector('#auth')).display === 'none', null, { timeout: 20000 });
await page.waitForSelector('#account .io-account-card', { timeout: 30000 });
await page.waitForTimeout(500);
const shell = await page.evaluate(() => ({
  sidebar: Boolean(document.querySelector('.io-phase1-sidebar')),
  nav: Boolean(document.querySelector('.io-phase1-nav')),
  lead: Boolean(document.querySelector('#io-lead-search')),
  role: document.querySelector('.io-phase1-user-meta span')?.textContent || '',
  overflow: document.documentElement.scrollWidth > innerWidth
}));
for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
  await page.setViewportSize({ width, height });
  await page.reload();
  await page.waitForSelector('#account .io-account-card', { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${output}/shell-${width}.png`, fullPage: false });
}

await page.setViewportSize({ width: 1440, height: 900 });
await page.reload();
await page.waitForSelector('.io-phase1-nav button[data-section="leads"]', { timeout: 30000 });
await page.waitForSelector('#account .io-account-card', { timeout: 30000 });
await page.evaluate(() => document.querySelector('.io-phase1-nav button[data-section="leads"]')?.click());
await page.evaluate(() => window.ioShowSection?.('leads'));
await page.waitForSelector('#io-lead-search', { timeout: 20000 });
await page.waitForTimeout(700);
const leadState = await page.evaluate(() => ({
  title: document.querySelector('#leads h1')?.textContent,
  search: Boolean(document.querySelector('#io-lead-search')),
  table: Boolean(document.querySelector('.io-leads-table')),
  empty: Boolean(document.querySelector('.io-empty')),
  drawer: Boolean(document.querySelector('.io-drawer')),
  overflow: document.documentElement.scrollWidth > innerWidth
}));
for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
  await page.setViewportSize({ width, height });
  await page.reload();
  await page.waitForSelector('#io-lead-search', { timeout: 30000 });
  await page.evaluate(() => window.ioShowSection?.('leads'));
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${output}/leads-${width}.png`, fullPage: false });
}
await page.setViewportSize({ width: 1440, height: 900 });
await page.locator('[data-new-lead]').click({ force: true });
await page.evaluate(() => document.querySelector('[data-save-lead]')?.click());
await page.waitForTimeout(250);
const validation = await page.evaluate(() => ({
  drawerOpen: document.querySelector('.io-drawer')?.classList.contains('open'),
  companyError: document.querySelector('[data-error-for="companyName"]')?.textContent,
  contactError: document.querySelector('[data-error-for="contactName"]')?.textContent
}));
console.log(JSON.stringify({ shell, leadState, validation, errors }, null, 2));
await browser.close();
