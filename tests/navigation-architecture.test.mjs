import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const shell = await readFile(new URL('../src/components/ui/phase1.js', import.meta.url), 'utf8');
const server = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');

test('navegação usa grupos operacionais e rótulos consistentes', () => {
  for (const label of ['Serviços e catálogo', 'Documentos/GED', 'Usuários e acesso']) {
    assert.match(shell, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(shell, /\['Operação',[\s\S]*Documentos\/GED/);
  assert.match(shell, /members', 'users/);
});

test('drawer mobile possui controle acessível e retorno de foco', () => {
  assert.match(shell, /aria-controls="io-phase1-sidebar"/);
  assert.match(shell, /sidebarRef\.id = 'io-phase1-sidebar'/);
  assert.match(shell, /event\.key === 'Escape'/);
  assert.match(shell, /lastFocusedBeforeMenu/);
});

test('menu desktop permanece expandido sem controle de recolhimento', () => {
  assert.match(shell, /document\.body\.classList\.remove\('nav-collapsed'\)/);
  assert.match(shell, /localStorage\.removeItem\('integralone\.navCollapsed'\)/);
  assert.doesNotMatch(server, /const shellCollapseScript/);
  assert.doesNotMatch(server, /body\.nav-collapsed\.auth-ready/);
});
