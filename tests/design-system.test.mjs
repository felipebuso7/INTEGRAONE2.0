import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('design system consolidado expõe tokens e estados globais compartilhados', async () => {
  const source = await readFile('src/server.js', 'utf8');
  for (const token of ['integral-design-system-consolidation', '--io-control-height:44px', '--io-focus-ring', '--io-color-disabled', '--io-color-error-bg', '--io-color-success-bg']) {
    assert.match(source, new RegExp(token.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&')));
  }
  for (const selector of ['.card', '.io-badge', '.tabs', '.io-drawer', '.io-toast', '.loading', '.empty', '.error', '.success', '.warning']) {
    assert.match(source, new RegExp(selector.replace('.', '\\.') + '[^\\n]*'));
  }
});
