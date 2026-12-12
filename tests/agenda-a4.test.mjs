import test from 'node:test';
import assert from 'node:assert/strict';
import { agendaUiScript } from '../src/agenda-ui-final.js';

test('A4 implementa atalhos, busca e ajuda acessível', () => {
  for (const marker of ["key==='?'", "key==='/'", "key==='a'", 'agendaA4Help', 'agendaA4SearchUi']) assert.ok(agendaUiScript.includes(marker), marker);
});

test('A4 implementa configurações, modo mobile e offline', () => {
  for (const marker of ['agendaA4SettingsUi', 'agenda-a4-fab', 'agendaA4TouchX', "window.addEventListener('offline'", 'integralone.agenda.settings']) assert.ok(agendaUiScript.includes(marker), marker);
});

test('A4 possui visão de três dias e navegação por período', () => {
  for (const marker of ["view==='three'", 'agendaA4RenderThree', 'agendaA4Navigate', 'agenda-time-shell']) assert.ok(agendaUiScript.includes(marker), marker);
});
