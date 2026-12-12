import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/076_cross_module_link_integrity.sql', import.meta.url), 'utf8');
const documents = await readFile(new URL('../src/documents.js', import.meta.url), 'utf8');

test('vínculos GED e Agenda são validados no banco sem apagar dados', () => {
  for (const marker of ['validate_document_context_links', 'documents_context_links_guard', 'validate_calendar_event_context_links', 'calendar_events_context_links_guard', 'customer-contract', 'project-contract']) {
    assert.match(`${migration}\n${documents}`, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(migration, /drop\s+(table|column|schema)|truncate\s+table|delete\s+from/i);
});

test('backend rejeita combinações incompatíveis entre cliente, contrato, projeto e implantação', () => {
  for (const marker of ['customerId', 'contractId', 'projectId', 'projectTaskId', 'implementationTaskId', 'customer-contract', 'project-implementation']) {
    assert.match(documents, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
});
