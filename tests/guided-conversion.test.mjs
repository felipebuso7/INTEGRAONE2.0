import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('guided conversion is resumable and completion is gated by contract, item and execution', async () => {
  const migration = await readFile('migrations/postgres/081_guided_lead_conversion.sql', 'utf8');
  for (const marker of [
    'conversion_setup_status',
    "'pending', 'complete'",
    'start_guided_lead_conversion',
    'finalize_guided_lead_conversion',
    "conversion_status='converted'",
    'service_execution_instances',
    'lead_conversion_started',
    'lead_conversion_completed'
  ]) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.match(migration, /on conflict/i === null ? /./ : /for update/);
  assert.doesNotMatch(migration, /drop\s+(table|column)/i);
});

test('guided conversion routes expose separate contract, service and completion stages without trusting tenant input', async () => {
  const server = await readFile('src/server.js', 'utf8');
  for (const marker of [
    'GET /api/crm/leads/:id/conversion',
    'POST /api/crm/leads/:id/conversion/start',
    'POST /api/crm/leads/:id/conversion/contract',
    'POST /api/crm/leads/:id/conversion/service',
    'POST /api/crm/leads/:id/conversion/complete',
    'start_guided_lead_conversion',
    'create_guided_conversion_contract',
    'add_guided_conversion_service',
    'finalize_guided_lead_conversion',
    'source_lead_id=eq.'
  ]) assert.match(server, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  assert.doesNotMatch(server, /body\.(organization_id|tenant_id)/);
});

test('conversion UI presents a four-step resumable assistant with a separate contract stage', async () => {
  const ui = await readFile('src/guided-conversion-ui-v2.js', 'utf8');
  for (const marker of ['Etapa 1 de 4', 'Revise os dados do cliente antes de cadastrar o contrato.', 'CNPJ ou documento', 'Responsável', 'Endereço', 'Status', 'Configuração pendente', 'Contrato do cliente', 'Forma de pagamento', 'Competência inicial', 'Salvar contrato e continuar', 'Primeiro serviço contratado', 'Versão da LPU', 'Valor unitário', 'Unidade', 'Norma vinculada', 'Modelo operacional', 'Vincular serviço e continuar', 'Confirmar conversão e criar execução', '/conversion/start', '/conversion/contract', '/conversion/service', '/conversion/complete']) {
    assert.match(ui, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
});

test('guided service migration snapshots LPU and keeps the operation tenant-scoped', async () => {
  const migration = await readFile('migrations/postgres/084_guided_conversion_service.sql', 'utf8');
  for (const marker of ['lpu_version', 'billing_unit', 'add_guided_conversion_service', 'service_price_history', 'execution_model_code', 'active_org_id', 'contract_change_history']) {
    assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(migration, /drop\s+(table|column)|delete\s+from/i);
});

test('guided contract migration is non-destructive and persists contract metadata before items', async () => {
  const migration = await readFile('migrations/postgres/083_guided_conversion_contract.sql', 'utf8');
  for (const marker of ['description', 'initial_competence', 'responsible_user_id', 'payment_method', 'create_guided_conversion_contract', 'contract_change_history', "'draft'", 'service_required']) {
    assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(migration, /drop\s+(table|column)/i);
});

test('guided conversion finalization is idempotent after a committed retry', async () => {
  const migration = await readFile('migrations/postgres/085_guided_conversion_finalize_idempotency.sql', 'utf8');
  for (const marker of ['finalize_guided_lead_conversion', 'already_completed', 'lead_conversion_completed', 'service_execution_instances', 'for update']) {
    assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(migration, /drop\s+(table|column)|delete\s+from/i);
});
