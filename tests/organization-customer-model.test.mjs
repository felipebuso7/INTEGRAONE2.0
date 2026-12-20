import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('documenta organização como tenant e cliente como registro da carteira', async () => {
  const doc = await readFile(new URL('../docs/saas/organizacoes-e-clientes.md', import.meta.url), 'utf8');
  assert.match(doc, /Organização\/ambiente \(tenant\)/);
  assert.match(doc, /customers\.organization_id/);
  assert.match(doc, /Não é correto criar automaticamente uma organização para cada cliente comercial/);
});

test('interface explica a diferença entre ambiente e cliente', async () => {
  const ui = await readFile(new URL('../src/organization-concept-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /Cliente e ambiente são conceitos diferentes/);
  assert.match(ui, /Criar novo ambiente/);
  assert.match(ui, /Clientes/);
});
