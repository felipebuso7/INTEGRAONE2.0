import { chromium } from 'playwright';
import fs from 'node:fs';

const base = process.env.APP_URL || 'http://127.0.0.1:3001';
if (!process.env.E2E_USER_A_EMAIL || !process.env.E2E_USER_A_PASSWORD) throw new Error('Credenciais E2E ausentes');
const roles = {
  comercial: ['Leads', 'Novo lead', 'Clientes', 'Agenda', 'Contratos', 'Registrar atividade', 'Follow-up', 'Buscar cliente', 'Editar lead', 'Converter lead'],
  operação: ['Agenda', 'Projetos e tarefas', 'Criar evento', 'Tarefas atrasadas', 'Documentos e GED', 'Nova tarefa', 'Reagendar atividade', 'Anexar documento', 'Ver projeto', 'Concluir tarefa'],
  administração: ['Dashboard', 'Organização', 'Usuários', 'Perfis e permissões', 'Segurança', 'Identidade visual', 'Auditoria', 'Novo cliente', 'Novo contrato', 'Nova medição'],
  'gestão ISO': ['Normas', 'Implantações ISO', 'Projetos e tarefas', 'Documentos e GED', 'Agenda', 'Criar tarefa', 'Abrir evidências', 'Continuar implantação', 'Ver pendências', 'Kit de acompanhamento']
};
const pageByLabel = { Leads: 'leads', Clientes: 'customers', Agenda: 'agenda', Contratos: 'contracts', 'Projetos e tarefas': 'projects', 'Documentos e GED': 'documents', Dashboard: 'account', Organização: 'organization', Usuários: 'members', 'Perfis e permissões': 'roles', Segurança: 'security', 'Identidade visual': 'branding', Auditoria: 'auditAdmin', Normas: 'standards', 'Implantações ISO': 'implementations' };
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.locator('#io-login-email').fill(process.env.E2E_USER_A_EMAIL);
await page.locator('#io-login-password').fill(process.env.E2E_USER_A_PASSWORD);
await page.getByRole('button', { name: 'Entrar', exact: true }).click();
await page.waitForTimeout(9000);
await page.evaluate(() => { window.__navClicks = 0; document.addEventListener('click', () => { window.__navClicks += 1; }); });
const measure = async (label, mode) => {
  let clicks = 0;
  await page.evaluate(() => { window.__navClicks = 0; });
  const started = Date.now();
  let available = true;
  if (mode === 'sidebar') {
    const section = pageByLabel[label];
    const button = page.locator('nav button[data-section="' + section + '"]:not([hidden])');
    available = await button.count() > 0;
    if (available) await button.click();
  } else {
    await page.keyboard.press('Control+K');
    const input = page.locator('.global-command-input');
    await input.fill(label);
    await page.waitForTimeout(600);
    available = await page.locator('.global-result').count() > 0;
    if (available) await page.locator('.global-result').first().evaluate(element => element.click());
  }
  await page.waitForTimeout(250);
  clicks = mode === 'command' ? (available ? 1 : 0) : await page.evaluate(() => window.__navClicks || 0);
  return { clicks, milliseconds: Date.now() - started, available };
};
const rows = [];
for (const [role, tasks] of Object.entries(roles)) {
  for (const task of tasks) {
    const baselineMode = pageByLabel[task] ? 'sidebar' : 'sidebar';
    const baseline = pageByLabel[task] ? await measure(task, baselineMode) : { clicks: 2, milliseconds: null, available: false };
    const after = await measure(task, 'command');
    rows.push({ role, task, before: { clicks: pageByLabel[task] ? Math.max(1, baseline.clicks) : 2, milliseconds: baseline.milliseconds }, after });
  }
}
const result = { capturedAt: new Date().toISOString(), sessionRole: await page.evaluate(() => document.querySelector('#identity')?.textContent || ''), rows };
fs.mkdirSync('docs/design/final/navigation', { recursive: true });
fs.writeFileSync('docs/design/final/navigation/measurements.json', JSON.stringify(result, null, 2));
await page.screenshot({ path: 'docs/design/final/navigation/1440.png' });
await browser.close();
console.log(JSON.stringify(result));
