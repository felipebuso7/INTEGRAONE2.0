import { readFile, writeFile } from 'node:fs/promises';

const migrations = [
  '007_service_catalog.sql',
  '008_tenant_active_org_guards.sql',
  '009_security_audit_guards.sql',
  '010_atomic_persistence_guards.sql',
  '011_audit_write_guard.sql',
  '012_integrity_hardening.sql',
  '013_standards_master.sql',
  '014_projects_tasks.sql',
  '015_crm_commercial_customer_policy.sql',
  '016_iso_implementations.sql',
  '017_basic_contracts.sql',
  '018_enable_standards_rls.sql',
  '019_service_execution_models.sql',
  '020_trainings.sql',
  '021_professional_allocations.sql',
  '022_agenda_ritos.sql'
];
const chunks = ['-- Integral One V2: pacote pendente identificado no inventário remoto.', '-- Não executar em outro projeto. Validar o Project Reference antes de colar no SQL Editor.', 'begin;'];
for (const name of migrations) {
  chunks.push(`\n-- BEGIN MIGRATION ${name}`);
  chunks.push(await readFile(new URL(`../migrations/postgres/${name}`, import.meta.url), 'utf8'));
  chunks.push(`-- END MIGRATION ${name}\n`);
}
chunks.push('commit;');
await writeFile(new URL('../supabase_apply_pending.sql', import.meta.url), `${chunks.join('\n')}\n`, 'utf8');
console.log(`Generated ${migrations.length} migrations without secrets.`);
