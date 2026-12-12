import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../migrations/postgres/023_documents_ged.sql', import.meta.url), 'utf8');
const routes = await readFile(new URL('../src/documents.js', import.meta.url), 'utf8');
const isoRoutes = await readFile(new URL('../src/implementations.js', import.meta.url), 'utf8');
const isoMigration = await readFile(new URL('../migrations/postgres/072_iso_document_versions_reviews.sql', import.meta.url), 'utf8');
test('GED possui documentos, versões, Storage privado e RLS', () => {
  for (const table of ['documents', 'document_versions']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['integralone-documents', 'documents_customer_org_fk', 'document_versions_number_unique', 'enable row level security', 'storage.objects', 'split_part']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop\s+table|truncate\s+table|delete\s+from/i);
});
test('GED protege upload, versão, aprovação e download', () => {
  for (const marker of ['/api/documents', 'documents.read', 'documents.manage', 'documents.approve', 'storageUpload', 'storageSignedUrl', 'contentBase64', 'organization.id', 'absoluteSignedUrl']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
});

test('GED filtra status corretamente e valida autor no tenant', () => {
  assert.match(routes, /requestedStatus \? `status=eq/);
  assert.match(routes, /O autor deve pertencer à organização ativa/);
});

test('GED ISO possui versões, revisão futura, histórico e Storage privado', () => {
  for (const marker of ['implementation_document_versions', 'implementation_document_history', 'next_review_date', 'review_periodicity', 'implementation_documents_phase_org_fk', 'enable row level security', 'integralone_iso_document_storage_read']) assert.match(isoMigration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const marker of ['/documents/:documentId/versions', '/documents/:documentId/review', '/documents/:documentId/download', '/documents/:documentId/history', 'scheduleDocumentReview', 'implementation_approvals', 'documentHistory']) assert.match(isoRoutes, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(isoMigration, /drop\s+table|truncate\s+table|delete\s+from/i);
});
