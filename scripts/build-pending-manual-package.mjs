import { readFile, writeFile } from 'node:fs/promises';

const migrations = [
  ['007', 'catálogo de serviços e histórico de preços', '001, 002', 'service_categories, services, service_price_history', 'RLS e índices do catálogo'],
  ['008', 'contexto de organização ativa e guards de tenant', '001, 002, 007', 'funções e guards de tenant', 'policies e funções de contexto'],
  ['009', 'guards de segurança e auditoria', '001, 008', 'funções/policies de segurança', 'policies e auditoria'],
  ['010', 'persistência atômica', '003, 004, 007, 009', 'funções de conversão e persistência', 'funções e índices'],
  ['011', 'proteção de escrita de auditoria', '001, 009, 010', 'funções de auditoria', 'policies/guards'],
  ['012', 'endurecimento de integridade', '001-011', 'constraints e FKs compostas', 'policies e funções SECURITY DEFINER'],
  ['013', 'cadastro mestre de normas', '001, 008, 009', 'standards e hierarquia de templates', 'RLS e índices'],
  ['014', 'projetos, equipes e tarefas', '001, 003, 007, 013', 'projects, project_tasks e equipes', 'RLS, FKs e índices'],
  ['015', 'políticas comerciais de clientes e contatos', '003, 004, 008, 009', 'policies comerciais', 'RLS e funções'],
  ['016', 'implantações ISO versionadas', '013, 014', 'implementations e cópia hierárquica', 'RLS, FKs e índices'],
  ['017', 'contratos básicos e itens LPU', '003, 007, 014', 'contracts, contract_items e histórico', 'RLS, FKs, constraints e índices'],
  ['018', 'RLS da hierarquia de normas', '013', 'policies das tabelas de normas', 'RLS'],
  ['019', 'modelos de execução de serviços', '001, 007, 017', 'service_execution_models e históricos; colunas em services/contract_items/projects', 'funções, triggers, RLS e índices'],
  ['020', 'treinamentos, turmas, participantes e evidências', '014, 017, 019', 'trainings, training_classes, training_participants, training_materials, training_evidences, training_certificates', 'RLS, FKs e índices'],
  ['021', 'alocações profissionais de técnicos', '014, 017, 019', 'professional_allocations e tabelas de ausência, atividade, ocorrência, competência e histórico', 'trigger, RLS, FKs, constraints e índices'],
  ['022', 'agenda e ritos', '014, 017, 019, 020, 021', 'calendar_events, calendar_event_participants, calendar_event_occurrences, calendar_event_history', 'RLS, FKs, constraints e índices']
  ,['023', 'documentos e GED versionado', '001, 014, 016, 017', 'documents, document_versions e bucket privado integralone-documents', 'RLS, Storage policies, FKs, constraints e índices']
  ,['024', 'portal externo do cliente', '014, 022, 023', 'customer_portal_members, projeto access, comentários, evidências e auditoria', 'RLS, funções SECURITY DEFINER e Storage policies']
  ,['025', 'medições e competências mensais', '017, 020, 024', 'measurement_competencies, measurement_entries, measurement_adjustments, measurement_history', 'RLS, triggers, FKs, constraints e índices']
];

const chunks = [
  '-- Integral One V2 — pacote SQL manual de migrations não confirmadas remotamente.',
  '-- Projeto alvo: Supabase IntegraOne. Confirmar o Project Reference antes da execução.',
  '-- Este arquivo não é evidência de aplicação remota. Executar uma migration por vez.',
  '-- Não contém DROP TABLE, TRUNCATE ou DELETE FROM.',
  'begin;'
];

for (const [number, purpose, deps, tables, objects] of migrations) {
  const names = { '007': 'service_catalog.sql', '008': 'tenant_active_org_guards.sql', '009': 'security_audit_guards.sql', '010': 'atomic_persistence_guards.sql', '011': 'audit_write_guard.sql', '012': 'integrity_hardening.sql', '013': 'standards_master.sql', '014': 'projects_tasks.sql', '015': 'crm_commercial_customer_policy.sql', '016': 'iso_implementations.sql', '017': 'basic_contracts.sql', '018': 'enable_standards_rls.sql', '019': 'service_execution_models.sql', '020': 'trainings.sql', '021': 'professional_allocations.sql', '022': 'agenda_ritos.sql', '023': 'documents_ged.sql', '024': 'customer_portal.sql', '025': 'measurements.sql' };
  const name = `${number}_${names[number]}`;
  chunks.push(`\n-- MIGRATION ${number}: ${purpose}`);
  chunks.push(`-- Dependências: ${deps}`);
  chunks.push(`-- Tabelas/entidades: ${tables}`);
  chunks.push(`-- Policies/funções/índices: ${objects}`);
  chunks.push(`-- BEGIN ${name}`);
  chunks.push(await readFile(new URL(`../migrations/postgres/${name}`, import.meta.url), 'utf8'));
  chunks.push(`-- END ${name}`);
}

chunks.push('commit;');
await writeFile(new URL('../supabase_pending_migrations.sql', import.meta.url), `${chunks.join('\n')}\n`, 'utf8');
console.log(`Generated ${migrations.length} pending migrations without secrets.`);
