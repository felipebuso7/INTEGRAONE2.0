import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const ui = await readFile(new URL('../src/agenda-ui-final.js', import.meta.url), 'utf8');

test('A2 possui renderização persistida para dia, semana, mês, ano e agenda', () => {
  for (const marker of ['renderTimeGrid', 'renderYear', "view==='month'", "view==='list'", 'agenda-time-shell', 'agenda-all-day', 'agenda-now-line', 'agenda-year-grid', 'agenda-event']) {
    assert.match(ui, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(ui, /new Date\(e\.starts_at\)<end&&new Date\(e\.ends_at\)>start/);
  assert.match(ui, /calendar-toggle/);
  assert.match(ui, /history\.replaceState/);
});

test('A2 usa a paleta de eventos e mantém os estados sem dados', () => {
  for (const color of ['tomate', 'flamingo', 'tangerina', 'banana', 'salvia', 'manjericao', 'pavao', 'mirtilo', 'lavanda', 'uva', 'grafite']) assert.match(ui, new RegExp(color));
  assert.match(ui, /Nenhuma atividade encontrada neste período/);
  assert.match(ui, /Não foi possível carregar a agenda/);
});
