import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('fundação de UX mantém tokens, agrupamento de navegação e rótulos operacionais', async () => {
  const source = await readFile('src/ux-foundation.js', 'utf8');
  for (const token of ['--io-control-height:44px', '--io-content-gutter', '--io-page-gap', '--io-section-gap']) assert.match(source, new RegExp(token.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&')));
  for (const label of ['Clientes e contratos', 'Serviços', 'Operação', 'Financeiro', 'Gestão ISO', 'Administração', 'Medições e boletins', 'Implantações ISO']) assert.match(source, new RegExp(label));
  assert.doesNotMatch(source, /Catálogo e serviços/);
  assert.match(source, /new MutationObserver/);
  assert.doesNotMatch(source, /!important/);
});
