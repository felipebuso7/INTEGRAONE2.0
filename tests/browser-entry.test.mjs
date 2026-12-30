import test from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { once } from 'node:events';

test('HTML entregue compila todos os scripts de login, operação e portal', async t => {
  process.env.NODE_ENV = 'test';
  const { server } = process.env.IO_TEST_DIST === '1'
    ? await import('../dist/src/server.js')
    : await import('../src/server.js');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const path of ['/', '/dashboard', '/leads', '/agenda', '/catalogo-lpu', '/usuarios', '/normas', '/portal']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    if(path==='/catalogo-lpu') {
      assert.match(html,/lpu24/);
      assert.equal(response.headers.get('cache-control'),'private, no-store');
    }
    if(path==='/normas') assert.match(html,/gi-catalog/);
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length > 0);
    const seen = new Set();
    for (const [index, [, attrs, source]] of scripts.entries()) {
      if (attrs.includes('application/json')) continue;
      const code = source.trim();
      if (code) {
        assert.ok(!seen.has(code), path + ' script repetido ' + index);
        seen.add(code);
        assert.doesNotMatch(code, /window\.MutationObserver\s*=/);
      }
      new Script(source, { filename: path + ':' + (attrs || index) });
    }
    assert.equal(html.includes('<html data-public-login="true"'), path === '/' || path === '/portal');
    if (path === '/portal') continue;
    assert.match(html, /<script id="integral-organization-concept-script">/);
    assert.match(html, /<link rel="icon"/);
  }
  const version = await fetch(base + '/api/version');
  assert.equal(version.status, 200);
  assert.equal(version.headers.get('cache-control'), 'no-store');
  assert.deepEqual(Object.keys(await version.json()), ['commit', 'environment', 'builtAt']);
  for (const path of ['/catalogo', '/servicos']) {
    const redirected = await fetch(base + path, { redirect: 'manual' });
    assert.equal(redirected.status, 308);
    assert.equal(redirected.headers.get('location'), '/catalogo-lpu');
  }
  for (const path of ['/api/auth/session', '/api/crm/leads', '/api/admin/members']) {
    assert.equal((await fetch(base + path)).status, 401, path);
  }
  const unauthorized=await fetch(base+'/api/global-catalog',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'list',data:{}})});
  assert.equal(unauthorized.status,401);
});
