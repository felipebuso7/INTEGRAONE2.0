import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const routeText = await readFile(new URL('../src/dashboard.js', import.meta.url), 'utf8');
const uiText = await readFile(new URL('../src/dashboard-metrics-ui.js', import.meta.url), 'utf8');

test('dashboard usa consultas autorizadas e estados operacionais, não contagem visual genérica', () => {
  for (const marker of [
    "status=eq.active",
    "status=in.(active)",
    "status=in.(draft,in_review,contested)",
    "status=in.(draft)",
    "status=in.(draft,pending,rejected)",
    "status=not.in.(cancelled,archived)",
    "customer_portal_members",
    "generatedAt"
  ]) assert.match(routeText, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(uiText, /\/api\/dashboard\/summary/);
  assert.match(uiText, /data-dashboard-section/);
  assert.match(routeText, /implementationDocuments/);
  assert.match(routeText, /implementation_id=in/);
});
