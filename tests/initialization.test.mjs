import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const ui = await readFile(new URL('../src/ui.js', import.meta.url), 'utf8');
const shell = await readFile(new URL('../src/components/ui/phase1.js', import.meta.url), 'utf8');
const server = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');

test('inicialização aguarda sessão, permissões e tenant antes de expor o shell', () => {
  assert.match(ui, /__ioBootstrapLoading/);
  assert.match(ui, /__ioBootstrapReady=false/);
  assert.match(ui, /await Promise\.all\(\[(?:loadOrgs\(signal\),loadPermissions\(signal\)|loadPermissions\(signal\),loadOrgs\(signal\))\]\)/);
  assert.match(ui, /bootstrapController\?\.abort\(\)/);
  assert.match(ui, /async function load\(force=false\)/);
  assert.match(ui, /window\.__ioManagedLogin=true/);
  assert.match(ui, /if\(!target\)\{applyNavigation\(\);return\}/);
  assert.match(server, /loginFunctionalBehaviorFix\.replace\('if\(form&&email&&password&&message\)\{'/);
  assert.match(ui, /generation!==bootstrapGeneration/);
  assert.match(ui, /integralone:logout-start/);
  assert.match(ui, /__ioBootstrapReady=true/);
  assert.match(ui, /history\.replaceState\(\{\},'', '\/dashboard'\)/);
  assert.match(ui, /dispatchEvent\(new Event\('integralone:authenticated'\)\)/);
  assert.match(shell, /!window\.__ioBootstrapReady/);
  assert.match(shell, /window\.__ioShellReady/);
  assert.match(shell, /window\.__ioShellBuilding/);
  assert.match(shell, /if \(window\.__ioBootstrapReady\) boot\(\)/);
  assert.doesNotMatch(shell, /setTimeout\(\(\)=>boot\(\)\.catch/);
  assert.match(ui, /io-bootstrap-error/);
  assert.match(ui, /throw e/);
  assert.match(server, /if\s*\(\s*!member\s*\)\s*return null/);
  assert.match(shell, /memberLoadGeneration/);
  assert.match(shell, /generation !== memberLoadGeneration/);
});

test('componentes assíncronos não mantêm polling nem atualizam após logout', async () => {
  const phase2 = await readFile(new URL('../src/components/ui/phase2.js', import.meta.url), 'utf8');
  const metrics = await readFile(new URL('../src/dashboard-metrics-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(phase2, /window\.setInterval\(tryMount/);
  assert.match(phase2, /__ioBootstrapReady/);
  assert.match(phase2, /integralone:logout-start/);
  assert.match(metrics, /AbortController/);
  assert.match(metrics, /signal:controller\.signal/);
  assert.match(metrics, /token!==generation/);
  assert.match(metrics, /integralone:logout-start/);
  assert.doesNotMatch(server, /window\.setInterval\(tryMount, 700\)/);
  assert.match(server, /dashboardProfileScriptStable/);
  assert.match(server, /integral-login-recovery-link/);
  assert.match(server, /auth-link-button\{display:flex!important;width:100%/);
});
