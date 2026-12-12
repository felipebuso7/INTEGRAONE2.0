import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const migration = fs.readFileSync(new URL('../migrations/postgres/014_projects_tasks.sql', import.meta.url), 'utf8');
const dependencyMigration = fs.readFileSync(new URL('../migrations/postgres/033_project_task_dependencies_history.sql', import.meta.url), 'utf8');
const routes = fs.readFileSync(new URL('../src/projects.js', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../src/projects-ui-fixed.js', import.meta.url), 'utf8');

test('projetos, equipes e tarefas possuem persistência, FKs, constraints e RLS', () => {
  for (const table of ['teams', 'team_members', 'projects', 'project_tasks']) assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
  for (const marker of ['projects_client_org_fk', 'projects_responsible_org_fk', 'project_tasks_project_org_fk', 'project_tasks_responsible_org_fk', 'projects_read_scoped', 'project_tasks_write_scoped']) assert.match(migration, new RegExp(marker));
  assert.match(migration, /progress|status/);
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('backend deriva organização, valida responsáveis e calcula progresso pelas tarefas', () => {
  assert.match(routes, /organization_id: organization\.id/);
  assert.match(routes, /project_tasks\?organization_id/);
  assert.match(routes, /completed_task_count/);
  assert.match(routes, /projects\.manage/);
  assert.doesNotMatch(routes, /tenant_id\s*:/);
  assert.match(routes, /requestedStatus \? `status=eq/);
  assert.match(routes, /contract\.customer_id !== body\.clientId/);
});

test('progresso do projeto ignora tarefas canceladas e arquivadas', () => {
  assert.match(routes, /status=not\.in\.\(cancelled,archived\)/);
});

test('dependências e histórico de operação são aditivos e tenant-scoped', () => {
  for (const marker of ['add column if not exists depends_on_task_id', 'project_tasks_dependency_org_fk', 'project_tasks_not_self_dependent', 'project_tasks_dependency_idx', 'project_task_created', 'project_task_updated']) assert.match(dependencyMigration, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&'), 'i'));
  assert.doesNotMatch(dependencyMigration, /\bdrop\s+(table|column|schema|policy)\b|\btruncate\b|\bdelete\s+from\b/i);
  for (const marker of ['dependsOnTaskId', 'A dependência deve pertencer ao mesmo projeto', 'project_task_created', 'project_task_updated', 'history', 'teamSummary']) assert.match(routes + dependencyMigration + ui, new RegExp(marker.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&'), 'i'));
});

test('interface oferece projetos, equipes, tarefas, estados e progresso', () => {
  for (const marker of ['Projetos e tarefas', 'Novo projeto', 'projectSearch', 'Nova tarefa', 'Progresso']) assert.match(ui, new RegExp(marker));
});
