import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

await mkdir('docs/design/after-google/agenda-a1', { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto(process.env.E2E_BASE_URL || 'http://127.0.0.1:3001/');
await page.getByRole('textbox').nth(0).fill(process.env.INTEGRAL_ONE_TEST_A_EMAIL);
await page.getByRole('textbox').nth(1).fill(process.env.INTEGRAL_ONE_TEST_A_PASSWORD);
await page.getByRole('button', { name: 'Entrar', exact: true }).click();
await page.waitForTimeout(1800);
await page.evaluate(() => document.querySelector('button[data-section="agenda"]').click());
await page.waitForTimeout(2200);
const initial = await page.evaluate(() => ({
  agenda: document.querySelector('#agenda')?.hidden === false,
  select: Boolean(document.querySelector('#agendaViewSelect')),
  collapse: Boolean(document.querySelector('#agendaPanelToggle')),
  views: [...document.querySelectorAll('[data-agenda-view]')].map((item) => item.textContent),
  horizontal: document.documentElement.scrollWidth > innerWidth,
}));
await page.screenshot({ path: 'docs/design/after-google/agenda-a1/1440-week.png', fullPage: true });
await page.locator('#agendaViewSelect').selectOption('month');
await page.waitForTimeout(1800);
const month = await page.evaluate(() => ({
  url: location.pathname,
  pressed: document.querySelector('[data-agenda-view="month"]')?.getAttribute('aria-pressed'),
  board: Boolean(document.querySelector('.agenda-grid.month')),
  boardText: document.querySelector('#agendaBoard')?.textContent?.slice(0, 160),
}));
await page.screenshot({ path: 'docs/design/after-google/agenda-a1/1440-month.png', fullPage: true });
await page.locator('#agendaPanelToggle').click();
const collapsed = await page.evaluate(() => ({
  hidden: document.querySelector('.agenda-sidebar')?.hidden,
  expanded: document.querySelector('#agendaPanelToggle')?.getAttribute('aria-expanded'),
}));
await page.screenshot({ path: 'docs/design/after-google/agenda-a1/1440-collapsed.png', fullPage: true });
await page.setViewportSize({ width: 1024, height: 768 });
await page.screenshot({ path: 'docs/design/after-google/agenda-a1/1024.png', fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
const mobile = await page.evaluate(() => ({
  horizontal: document.documentElement.scrollWidth > innerWidth,
  drawer: document.querySelector('#agendaDrawer')?.hidden,
}));
await page.screenshot({ path: 'docs/design/after-google/agenda-a1/390.png', fullPage: true });
console.log(JSON.stringify({ initial, month, collapsed, mobile, errors }));
await browser.close();
