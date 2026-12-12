import { readFile, writeFile } from 'node:fs/promises';

const files = [
  ['022', '022_agenda_ritos.sql', 'Agenda e ritos', '014, 017, 019, 020, 021'],
  ['023', '023_documents_ged.sql', 'GED, versões e Storage privado', '001, 014, 016, 017'],
  ['024', '024_customer_portal.sql', 'Portal externo do cliente', '014, 022, 023'],
  ['025', '025_measurements.sql', 'Medições e competências mensais', '017, 020, 024']
];
const chunks = [
  '-- Integral One V2 — migrations 022–025 para execução manual no Supabase IntegraOne.',
  '-- Gerado localmente; não é evidência de aplicação remota.',
  '-- Ordem obrigatória: 022 → 023 → 024 → 025.',
  '-- Sem DROP TABLE, TRUNCATE ou DELETE FROM. Executar o arquivo inteiro.',
  'begin;'
];
for (const [number, filename, purpose, dependencies] of files) {
  let sql = await readFile(new URL(`../migrations/postgres/${filename}`, import.meta.url), 'utf8');
  if (number === '024') {
    const policies = ['portal_members_self_read','portal_members_admin_manage','portal_project_access_self_read','portal_project_access_admin_manage','portal_comments_read','portal_comments_insert','portal_evidence_self_read','portal_evidence_insert','portal_audit_self_read','portal_audit_insert','projects_portal_read','project_tasks_portal_read','calendar_events_portal_read','documents_portal_read'];
    const drops = policies.map(p => `drop policy if exists ${p} on public.${p.includes('portal_members') ? 'customer_portal_members' : p.includes('project_access') ? 'customer_portal_project_access' : p.includes('comments') ? 'customer_portal_comments' : p.includes('evidence') ? 'customer_portal_evidence' : p.includes('audit') ? 'customer_portal_audit' : p === 'projects_portal_read' ? 'projects' : p === 'project_tasks_portal_read' ? 'project_tasks' : p === 'calendar_events_portal_read' ? 'calendar_events' : 'documents'};`).join('\n');
    sql = sql.replace('create policy portal_members_self_read', `${drops}\ncreate policy portal_members_self_read`);
  }
  if (number === '025') {
    const policies = [
      ['measurements_member_read','measurement_competencies'],['measurements_operation_write','measurement_competencies'],['measurement_entries_member_read','measurement_entries'],['measurement_entries_operation_write','measurement_entries'],['measurement_adjustments_manager_write','measurement_adjustments'],['measurement_history_member_read','measurement_history'],['measurement_history_member_insert','measurement_history'],['measurement_history_portal_insert','measurement_history'],['measurements_portal_approve','measurement_competencies']
    ];
    const drops = policies.map(([p,t]) => `drop policy if exists ${p} on public.${t};`).join('\n');
    sql = sql.replace('create policy measurements_member_read', `${drops}\ncreate policy measurements_member_read`);
  }
  chunks.push(`\n-- MIGRATION ${number}: ${purpose}\n-- Dependências: ${dependencies}\n-- BEGIN ${filename}\n${sql}\n-- END ${filename}`);
}
chunks.push('commit;');
chunks.push(`
-- VERIFICAÇÕES SOMENTE LEITURA — executar após o COMMIT acima.
-- 1) Tabelas dos módulos e schema correto.
select table_schema, table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('calendar_events','calendar_event_participants','calendar_event_occurrences','calendar_event_history','documents','document_versions','customer_portal_members','customer_portal_project_access','customer_portal_comments','customer_portal_evidence','customer_portal_audit','measurement_competencies','measurement_entries','measurement_adjustments','measurement_history')
order by table_name;

-- 2) RLS habilitado em todas as tabelas acima.
select n.nspname as schema_name, c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and c.relname in ('calendar_events','calendar_event_participants','calendar_event_occurrences','calendar_event_history','documents','document_versions','customer_portal_members','customer_portal_project_access','customer_portal_comments','customer_portal_evidence','customer_portal_audit','measurement_competencies','measurement_entries','measurement_adjustments','measurement_history')
order by c.relname;

-- 3) Policies reais.
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('calendar_events','calendar_event_participants','calendar_event_occurrences','calendar_event_history','documents','document_versions','customer_portal_members','customer_portal_project_access','customer_portal_comments','customer_portal_evidence','customer_portal_audit','measurement_competencies','measurement_entries','measurement_adjustments','measurement_history')
order by tablename, policyname;

-- 4) Storage privado e policies do bucket.
select id, name, public from storage.buckets where id = 'integralone-documents';
select schemaname, tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'integralone_documents_storage_%' order by policyname;

-- 5) Consultas de existência sem leitura de dados de negócio.
select count(*) as agenda_rows from public.calendar_events;
select count(*) as ged_rows from public.documents;
select count(*) as portal_rows from public.customer_portal_members;
select count(*) as measurement_rows from public.measurement_competencies;
`);
await writeFile(new URL('../supabase_migrations_022_025.sql', import.meta.url), `${chunks.join('\n')}\n`, 'utf8');
console.log('Generated supabase_migrations_022_025.sql');
