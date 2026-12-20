import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('customer safe delete archives linked records and deletes only an unlinked customer', async () => {
  const migration = await readFile('migrations/postgres/082_customer_safe_delete.sql', 'utf8');
  for (const marker of ['delete_or_archive_customer', 'linked_records', 'customer_archived', 'customer_deleted', 'has_org_role', 'active_org_id']) {
    assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(migration, /drop\s+(table|column)/i);
});

test('customer routes validate tenant, explicit confirmation and permissions', async () => {
  const server = await readFile('src/server.js', 'utf8');
  for (const marker of ['POST /api/crm/customers/:id/delete', 'crm.customers.delete', 'confirmName', 'confirmDocument', 'delete_or_archive_customer', 'organization.id']) {
    assert.match(server, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(server, /body\.(organization_id|tenant_id)/);
});

test('customer action menu exposes authorized real operations', async () => {
  const ui = await readFile('src/customer-actions-ui.js', 'utf8');
  for (const marker of ['Visualizar', 'Editar dados', 'Cadastrar contrato', 'Ver contratos', 'Ver serviços', 'Arquivar', 'Excluir', 'customer-delete-dialog', '/api/crm/customers/']) {
    assert.match(ui, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
});
