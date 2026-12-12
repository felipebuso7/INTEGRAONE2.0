import test from 'node:test';
import assert from 'node:assert/strict';
import { serviceExecutionInstancesUiScript } from '../src/service-execution-instances-ui.js';

test('jornadas operacionais são injetadas como script, não como texto visível', () => {
  assert.match(serviceExecutionInstancesUiScript, /^<script\b[^>]*>/);
  assert.match(serviceExecutionInstancesUiScript, /<\/script>$/);
  assert.match(serviceExecutionInstancesUiScript, /Jornadas dos serviços contratados/);
  assert.doesNotMatch(serviceExecutionInstancesUiScript, /^\(\(\)=>/);
});
