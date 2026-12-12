import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { agendaUiScript } from '../src/agenda-ui-final.js';
import { readFileSync } from 'node:fs';

test('A3 possui criação rápida, rascunho otimista e reversão', () => {
  for (const marker of ['agendaA3OpenQuick', 'agenda-a3-draft', 'Não foi possível salvar. Tente novamente.', 'agendaA3Move']) assert.ok(agendaUiScript.includes(marker), marker);
});

test('A3 possui ações de detalhe, edição, duplicação, exclusão e desfazer', () => {
  for (const marker of ['/duplicate', 'agendaA3Delete', '/restore', 'agendaA3OpenEdit', 'data-a3-undo']) assert.ok(agendaUiScript.includes(marker), marker);
});

test('A3 possui recorrência, escopo de edição e resize por ponteiros', () => {
  for (const marker of ['recurrenceRule', 'Repetir até', 'agendaA3ResizeStart', 'data-a3-resize', 'pointerdown']) assert.ok(agendaUiScript.includes(marker), marker);
});

test('backend A3 expõe edição completa, duplicação e restauração', () => {
  const source = readFileSync(new URL('../src/agenda.js', import.meta.url), 'utf8');
  for (const marker of ['/full', '/duplicate', '/restore']) assert.ok(source.includes(marker), marker);
});
