import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

await mkdir('docs/design/after-google/agenda-a2', { recursive: true });
console.log('a2 capture: launch');
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto('http://127.0.0.1:3001/');
console.log('a2 capture: login page');
await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
await page.getByRole('button', { name: 'Entrar', exact: true }).click();
await page.waitForTimeout(7000);
await page.locator('button[data-section="agenda"]').waitFor({ state: 'visible', timeout: 8000 });
await page.locator('button[data-section="agenda"]').click();
console.log('a2 capture: agenda opened');
await page.waitForTimeout(5000);
await page.evaluate(() => {
  window.activeSection?.('agenda');
  document.querySelectorAll('main section').forEach(section => { if (section.id === 'agenda' || section.closest('#agenda')) return; section.hidden = true; section.style.display = 'none'; });
  const agenda = document.querySelector('#agenda');
  if (agenda) { agenda.hidden = false; agenda.classList.add('active'); }
});
const views = process.env.A2_VIEW ? [process.env.A2_VIEW] : ['day', 'week', 'month', 'year', 'list'];
for (const view of views) {
  console.log(`a2 capture: ${view}`);
  await page.locator('#agendaViewSelect').selectOption(view);
  await page.waitForTimeout(5000);
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      document.querySelectorAll('main section').forEach(section => { if (section.id === 'agenda' || section.closest('#agenda')) return; section.hidden = true; section.style.display = 'none'; });
      const agenda = document.querySelector('#agenda');
      if (agenda) { agenda.hidden = false; agenda.classList.add('active'); }
    });
    await page.locator('#agenda').screenshot({ path: `docs/design/after-google/agenda-a2/${view}-${width}-v2.png` });
  }
}
await page.setViewportSize({ width: 1440, height: 900 });
const result = await page.evaluate(() => ({
  active: !document.querySelector('#agenda')?.hidden,
  view: document.querySelector('#agendaViewSelect')?.value,
  gridDay: Boolean(document.querySelector('.agenda-time-shell')),
  gridYear: Boolean(document.querySelector('.agenda-year-grid')),
  monthGrid: Boolean(document.querySelector('.agenda-grid.month')),
  horizontal: document.documentElement.scrollWidth > innerWidth,
  board: document.querySelector('#agendaBoard')?.textContent?.slice(0, 180),
}));
console.log(JSON.stringify({ result, errors }));
await browser.close();
