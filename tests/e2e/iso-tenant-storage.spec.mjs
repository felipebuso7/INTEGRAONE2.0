import { test, expect } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test('ISO · dois tenants isolam implantação, documentos e objetos privados', async ({ playwright }) => {
  const configuration = ['E2E_BASE_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY',
    ...['A','B'].flatMap(side => ['EMAIL','PASSWORD','ORG_ID','ISO_ID','DOCUMENT_ID'].map(key => 'E2E_USER_'+side+'_'+key))];
  const absent = configuration.filter(key => !process.env[key]);
  expect(absent, 'Configure fixtures de homologação para os dois lados').toEqual([]);
  const supabase = new URL(process.env.SUPABASE_URL);
  const sessions = [];

  async function login(side) {
    const get = key => process.env['E2E_USER_'+side+'_'+key];
    const context = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL });
    sessions.push(context);
    const login = await context.post('/api/auth/login', { data: { email: get('EMAIL'), password: get('PASSWORD') } });
    expect(login.status(), 'Login '+side).toBe(200);
    const cookie = (await context.storageState()).cookies.find(item => item.httpOnly && item.value.split('.').length===3);
    expect(Boolean(cookie), 'Sessão autenticada '+side).toBe(true);
    const session = globalThis.crypto.randomUUID();
    const headers = { 'x-integral-tenant-session': session };
    const activated = await context.post('/api/organizations/active', { headers, data: { organizationId: get('ORG_ID') } });
    expect(activated.status(), 'Ativação '+side).toBe(200);
    const document = await context.get('/api/documents/'+get('DOCUMENT_ID'), { headers });
    expect(document.status(), 'Documento próprio '+side).toBe(200);
    const row = (await document.json()).document;
    expect(row.organization_id===get('ORG_ID'), 'Documento pertence à empresa ativa').toBe(true);
    const object = row.versions?.[0]?.storage_path;
    expect(Boolean(object?.startsWith(get('ORG_ID')+'/')), 'Versão privada no prefixo do tenant').toBe(true);
    return {
      context, headers, org: get('ORG_ID'), document: get('DOCUMENT_ID'), implementation: get('ISO_ID'), object,
      storageHeaders: { ...headers, apikey: process.env.SUPABASE_ANON_KEY, authorization: 'Bearer '+cookie.value }
    };
  }

  async function objectRequest(actor, object, mode) {
    const encoded = object.split('/').map(encodeURIComponent).join('/');
    const url = new URL('/storage/v1/object/'+mode+'/integralone-documents/'+encoded, supabase);
    if(mode==='sign') return actor.context.post(url.href, { headers: actor.storageHeaders, data: { expiresIn: 30 } });
    return actor.context.get(url.href, { headers: actor.storageHeaders });
  }

  try {
    const a = await login('A');
    const b = await login('B');
    expect(a.org!==b.org, 'Empresas independentes').toBe(true);
    for (const [actor, other] of [[a,b],[b,a]]) {
      const own = await actor.context.get('/api/implementations/'+actor.implementation, { headers: actor.headers });
      expect(own.status(), 'Implantação própria').toBe(200);
      for (const route of ['/api/implementations/'+other.implementation, '/api/documents/'+other.document, '/api/documents/'+other.document+'/download']) {
        const denied = await actor.context.get(route, { headers: actor.headers });
        expect([403,404].includes(denied.status()), 'API rejeita ID cruzado').toBe(true);
      }
      for (const mode of ['authenticated','sign']) {
        expect((await objectRequest(actor, actor.object, mode)).status(), 'Acesso ao próprio arquivo').toBe(200);
        expect([400,401,403,404].includes((await objectRequest(actor, other.object, mode)).status()), 'Storage rejeita arquivo cruzado').toBe(true);
      }
      const anonymous = await actor.context.get(new URL('/storage/v1/object/public/integralone-documents/'+actor.object.split('/').map(encodeURIComponent).join('/'), supabase).href);
      expect([400,401,403,404].includes(anonymous.status()), 'Bucket não serve objetos pela rota pública').toBe(true);
    }
  } finally {
    await Promise.all(sessions.map(context => context.dispose()));
  }
});
