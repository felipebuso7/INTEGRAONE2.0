import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs';

const read = (file) => new Promise((resolve, reject) => readFile(new URL(file, import.meta.url), 'utf8', (e, d) => e ? reject(e) : resolve(d)));
const migration = await read('../migrations/postgres/017_basic_contracts.sql');
const paymentTermsMigration = await read('../migrations/postgres/045_contract_payment_terms.sql');
const routes = await read('../src/contracts.js');
const ui = await read('../src/contracts-ui.js');
const uiFix = await read('../src/contracts-ui-fix.js');

test('contratos possuem itens LPU, histórico, constraints e RLS por organização', () => {
  for (const table of ['contracts', 'contract_items', 'contract_change_history']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['contracts_customer_org_fk', 'contracts_number_org_unique', 'contract_items_service_org_fk', 'contract_items_contract_org_fk', 'contracts_read_scoped', 'contract_items_read_scoped', 'active_org_id()', 'create_contract_with_items', 'update_contract_with_items', 'archive_contract']) assert.match(migration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend deriva organização, valida cliente/itens e usa funções atômicas', () => {
  for (const marker of ['contracts.read', 'contracts.manage', 'create_contract_with_items', 'update_contract_with_items', 'archive_contract', 'customer_id', 'service_id', 'items']) assert.match(routes, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(routes, /body\.tenant_id|body\.organization_id/);
  assert.match(routes, /status=eq\.active/);
});

test('termos de parcelas e medições são aditivos e calculados na transação', () => {
  for (const marker of ['installment_count', 'payment_periodicity', 'measurement_count', 'contracts_installment_count_check', 'contracts_payment_periodicity_check', 'create_contract_with_items', 'update_contract_with_items']) assert.match(paymentTermsMigration, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(paymentTermsMigration, /drop table|truncate table|delete from/i);
});

test('interface permite criar, listar, visualizar, editar via API e arquivar', () => {
  for (const marker of ['Consulte vigências e serviços por contrato', 'Novo contrato', 'Adicionar serviço', 'Detalhes', 'Arquivar', '/api/contracts']) assert.match(ui, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const marker of ['status=active', 'Carregando clientes', 'Nenhum cliente ativo cadastrado', 'Cadastrar cliente', 'contractCustomerSearch']) assert.match(uiFix, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('filtros arquivados não combinam status ativo e vínculo de projeto valida o mesmo cliente', async () => {
  const server = await read('../src/server.js');
  const projects = await read('../src/projects.js');
  assert.match(routes, /requestedStatus \? `status=eq/);
  assert.match(server, /requestedStatus \? `status=eq/);
  assert.match(projects, /contract\.customer_id !== body\.clientId/);
  assert.match(projects, /Contrato arquivado não pode ser usado em um projeto/);
});

test('interface de LPU expõe gestão persistida de categorias', async () => {
  const server = await read('../src/server.js');
  for (const marker of ['lpuCategoryList', 'data-category-edit', 'data-category-archive', '/api/catalog/categories/']) assert.match(server, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});
