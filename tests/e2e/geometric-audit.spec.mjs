import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const required = ['E2E_USER_A_EMAIL', 'E2E_USER_A_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

test('auditoria geométrica do shell e telas comerciais', async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(missing.length > 0, `Variáveis E2E ausentes: ${missing.join(', ')}`);
  mkdirSync('docs/design/geometry/before', { recursive: true });
  mkdirSync('docs/design/geometry/after', { recursive: true });
  await login(page);
  await dismissOnboarding(page);
  const measurements = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1024, height: 768 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const section of ['dashboard', 'leads', 'customers', 'contracts']) {
      await openSection(page, section);
      await dismissOnboarding(page);
      await page.waitForTimeout(1_600);
      measurements.push({ viewport, section, ...(await page.evaluate(() => {
        const rect = selector => { const node = document.querySelector(selector); if (!node) return null; const box = node.getBoundingClientRect(); return { x: Math.round(box.x * 100) / 100, y: Math.round(box.y * 100) / 100, width: Math.round(box.width * 100) / 100, height: Math.round(box.height * 100) / 100 }; };
        const visible = selector => [...document.querySelectorAll(selector)].filter(node => node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0).length;
        const navItems = [...document.querySelectorAll('nav button[data-section]')].filter(node => { const box = node.getBoundingClientRect(); return box.width > 0 && box.height > 0 && box.right > 0 && box.left < innerWidth; }).map(node => { const box = node.getBoundingClientRect(); return { label: node.textContent.trim(), aria: node.getAttribute('aria-label'), x: box.x, y: box.y, width: box.width, height: box.height }; });
        const navGaps = [...document.querySelectorAll('nav .nav-group-buttons')].flatMap(group => { const rows = [...group.querySelectorAll(':scope > .io-nav-item, :scope > button[data-section]')].map(node => node.querySelector?.('button[data-section]') || node).filter(node => { const box = node.getBoundingClientRect(); return box.width > 0 && box.height > 0 && box.right > 0 && box.left < innerWidth; }).sort((a,b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y); return rows.slice(1).map((node, index) => { const current = node.getBoundingClientRect(); const previous = rows[index].getBoundingClientRect(); return Math.round((current.top - previous.bottom) * 100) / 100; }); });
        return { viewport: { width: innerWidth, height: innerHeight }, horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1, topbar: rect('.io-phase2-topbar, .io-topbar, header'), sidebar: rect('nav'), main: rect('main, #app main, .io-content'), breadcrumb: rect('.io-breadcrumb, [aria-label="Breadcrumb"], .breadcrumbs'), pageHeader: rect('.io-page-header'), heading: rect('h1'), firstCard: rect('.card, .io-card'), inputHeights: [...document.querySelectorAll('input,select')].filter(node => node.getBoundingClientRect().width > 0).slice(0, 12).map(node => Math.round(node.getBoundingClientRect().height * 100) / 100), rowHeights: [...document.querySelectorAll('#io-lead-results tbody tr')].slice(0, 5).map(node => Math.round(node.getBoundingClientRect().height * 100) / 100), navItems, navGaps, duplicateNavLabels: navItems.filter(item => item.aria && item.label !== item.aria).map(item => item.aria), visibleActionGroups: visible('.io-page-header button, .io-table-actions button') }; 
      })) });
      const current = measurements.at(-1);
      expect(current.horizontalOverflow, `${section} em ${viewport.width}px tem overflow horizontal`).toBe(false);
      expect(current.topbar?.height ?? 0).toBeLessThanOrEqual(viewport.width <= 700 ? 64.5 : 64.5);
      expect(current.duplicateNavLabels, `rótulos duplicados em ${section} ${viewport.width}px`).toEqual([]);
      expect(current.inputHeights.every(height => height >= 40 && height <= 48), `controle fora da altura nominal em ${section} ${viewport.width}px`).toBe(true);
      expect(current.rowHeights.every(height => height <= 120), `linhas excessivamente altas em ${section} ${viewport.width}px`).toBe(true);
      expect(current.navGaps.every(gap => gap >= 3.99), `itens da navegação encostados em ${section} ${viewport.width}px`).toBe(true);
      await page.screenshot({ path: `docs/design/geometry/after/${section}-${viewport.width}.png`, fullPage: true });
    }
  }
  const serialized = JSON.stringify(measurements, null, 2);
  writeFileSync('docs/design/geometry/before/measurements.json', serialized);
  writeFileSync('docs/design/geometry/after/measurements.json', serialized);
  console.log(JSON.stringify(measurements));
  expect(measurements.length).toBe(12);
});

async function login(page) {
  await page.goto('/');
  await page.locator('#auth input').nth(0).fill(process.env.E2E_USER_A_EMAIL);
  await page.locator('#auth input').nth(1).fill(process.env.E2E_USER_A_PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 30_000 });
}

async function dismissOnboarding(page) {
  await page.waitForTimeout(1_000);
  for (let i = 0; i < 3; i += 1) {
    const later = page.getByRole('button', { name: 'Continuar depois', exact: true });
    if (await later.isVisible().catch(() => false)) await later.click({ force: true });
    const dismiss = page.getByRole('button', { name: 'Dispensar orientação', exact: true });
    if (await dismiss.isVisible().catch(() => false)) await dismiss.click({ force: true });
    await page.waitForTimeout(200);
  }
}

async function openSection(page, section) {
  if (section === 'dashboard') {
    await page.locator('nav button[data-section="account"]').first().evaluate(node => node.click());
  } else {
    const button = page.locator(`nav button[data-section="${section}"]:visible`).first();
    await expect(button).toBeVisible({ timeout: 10_000 });
    await button.evaluate(node => node.click());
  }
  await expect(page.locator(`#${section === 'dashboard' ? 'account' : section}`)).toBeVisible({ timeout: 10_000 });
}
