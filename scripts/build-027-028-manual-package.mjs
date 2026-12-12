import { readFile, writeFile } from 'node:fs/promises';

const files = [
  ['027', '027_organization_branding.sql', 'identidade visual por organização', '001 e 023'],
  ['028', '028_non_iso_service_operations.sql', 'operações recorrentes e avulsas', '014, 017 e 019']
];
const chunks = [
  '-- Integral One V2 — pacote manual seguro para o projeto Supabase IntegraOne.',
  '-- Contém somente 027 e 028, que não possuem DROP de tabela/dados.',
  '-- Não é evidência de aplicação remota; executar apenas no projeto correto.',
  'begin;'
];
for (const [number, filename, purpose, deps] of files) {
  const sql = await readFile(new URL(`../migrations/postgres/${filename}`, import.meta.url), 'utf8');
  chunks.push(`\n-- MIGRATION ${number}: ${purpose}\n-- Dependências: ${deps}\n-- BEGIN ${filename}\n${sql}\n-- END ${filename}`);
}
chunks.push(`commit;

-- VERIFICAÇÕES SOMENTE LEITURA
select table_schema, table_name from information_schema.tables
where table_schema='public' and table_name in ('organization_branding_history','service_operations','recurring_operation_routines','recurring_operation_indicators','recurring_operation_runs','service_operation_history')
order by table_name;

select n.nspname as schema_name, c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and c.relname in ('organization_branding_history','service_operations','recurring_operation_routines','recurring_operation_indicators','recurring_operation_runs','service_operation_history')
order by c.relname;

select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies where schemaname='public' and tablename in ('organization_branding_history','service_operations','recurring_operation_routines','recurring_operation_indicators','recurring_operation_runs','service_operation_history')
order by tablename, policyname;
`);
await writeFile(new URL('../supabase_pending_migrations_027_028.sql', import.meta.url), `${chunks.join('\n')}\n`, 'utf8');
console.log('Generated supabase_pending_migrations_027_028.sql');
