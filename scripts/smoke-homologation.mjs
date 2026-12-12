const base = String(process.env.APP_URL || process.env.E2E_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const email = process.env.SMOKE_USER_EMAIL || process.env.E2E_USER_A_EMAIL;
const password = process.env.SMOKE_USER_PASSWORD || process.env.E2E_USER_A_PASSWORD;
const fail = message => { console.error(`SMOKE_FAIL — ${message}`); process.exitCode = 1; };
const request = async (path, options = {}) => fetch(`${base}${path}`, { redirect: 'manual', ...options });

const health = await request('/api/health');
if (health.status !== 200) fail(`/api/health retornou HTTP ${health.status}`);
const page = await request('/');
if (page.status !== 200 || !(await page.text()).includes('Integral One')) fail(`página inicial indisponível (HTTP ${page.status})`);
if (!email || !password) { fail('SMOKE_USER_EMAIL/SMOKE_USER_PASSWORD ausentes; não foi possível testar autenticação real'); process.exit(); }

const login = await request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
const cookie = login.headers.get('set-cookie')?.split(';')[0];
if (login.status !== 200 || !cookie) { fail(`login retornou HTTP ${login.status}`); process.exit(); }
const session = await request('/api/auth/session', { headers: { cookie } });
if (session.status !== 200) fail(`sessão autenticada retornou HTTP ${session.status}`);
const dashboard = await request('/dashboard', { headers: { cookie } });
if (dashboard.status !== 200) fail(`dashboard retornou HTTP ${dashboard.status}`);
const logout = await request('/api/auth/logout', { method: 'POST', headers: { cookie } });
if (logout.status !== 200) fail(`logout retornou HTTP ${logout.status}`);
if (!process.exitCode) console.log(`SMOKE_OK — health, página inicial, login, sessão, dashboard e logout validados em ${base}`);
