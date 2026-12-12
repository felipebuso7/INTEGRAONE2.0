import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const base = process.env.BASE_URL || 'http://localhost:3000';
const outputRoot = process.env.SCREENSHOT_ROOT || 'docs/design/before-google';
const email = process.env.E2E_USER_A_EMAIL;
const password = process.env.E2E_USER_A_PASSWORD;
if (!email || !password) throw new Error('E2E_USER_A_EMAIL/E2E_USER_A_PASSWORD ausentes.');

const sizes = [
  ['1440', { width: 1440, height: 900 }],
  ['1024', { width: 1024, height: 768 }],
  ['390', { width: 390, height: 844 }],
];
const browser = await chromium.launch({ headless: true });
try {
  for (const [label, viewport] of sizes) {
    const page = await browser.newPage({ viewport });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('#io-login-email').fill(email);
    await page.locator('#io-login-password').fill(password);
    await page.locator('#login button[type="submit"]').click();
    await page.waitForURL(/\/dashboard|\/portal/, { timeout: 10000 });
    await page.waitForTimeout(2500);
    const target = `${outputRoot}/${label}`;
    await mkdir(target, { recursive: true });
    await page.screenshot({ path: `${target}/dashboard.png`, fullPage: true });
    const nav = page.locator('nav button[data-section]:not([hidden])');
    const sections = await nav.evaluateAll(buttons => buttons.map(button => button.dataset.section).filter(Boolean));
    for (const section of [...new Set(sections)]) {
      const button = page.locator(`nav button[data-section="${section}"]:not([hidden])`).first();
      if (!(await button.count())) continue;
      await button.evaluate(element => element.click());
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${target}/${section}.png`, fullPage: true });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
