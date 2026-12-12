import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const output = 'docs/design/after-fase2';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });

for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto('http://localhost:3000/dashboard');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${output}/login-${width}.png`, fullPage: false });
  const loginResponse = page.waitForResponse(response => response.url().includes('/api/auth/login') && response.request().method() === 'POST');
  await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
  await page.locator('#login button[type="submit"]').click();
  await loginResponse;
  await page.waitForSelector('.io-phase1-nav button[data-section="leads"]', { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('#app')?.style.display === 'block' && getComputedStyle(document.querySelector('#auth')).display === 'none', null, { timeout: 30000 });
  await page.waitForTimeout(12000);
  await page.screenshot({ path: `${output}/shell-${width}.png`, fullPage: false });
  await page.evaluate(() => window.ioShowSection?.('leads'));
  await page.waitForSelector('#io-lead-search', { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${output}/leads-${width}.png`, fullPage: false });
  await page.close();
}

await browser.close();
console.log('stable screenshots captured');
