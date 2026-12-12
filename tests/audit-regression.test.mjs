import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('audit security migration hardens administrative tenant scope', async () => {
  const sql = await readFile('migrations/postgres/009_security_audit_guards.sql', 'utf8');
  for (const required of ['organizations_admin_update', 'members_admin_insert', 'members_admin_update', 'audit_member_read', 'user_profiles_org_admin_read', 'user_profiles_org_admin_update', 'active_org_id()']) assert.match(sql, new RegExp(required.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&'), 'i'));
  assert.doesNotMatch(sql, /\\bdrop\\s+(table|column|schema|policy)\\b/i);
});

test('audited runtime has no SQLite adapter and does not trust tenant payload', async () => {
  const source = await readFile('src/server.js', 'utf8');
  assert.doesNotMatch(source, /sqlite|DatabaseSync/i);
  assert.doesNotMatch(source, /body\.tenant_id|body\.organization_id/);
});

test('expired authentication clears the stale session cookie', async () => {
  const source = await readFile('src/server.js', 'utf8');
  assert.match(source, /requireAuth\(req, res\).*setHeader\('set-cookie', authCookie\('', 0\)\)/);
});

test('P0/P1 persistence guards are transactional and credential-aware', async () => {
  const migration = await readFile('migrations/postgres/010_atomic_persistence_guards.sql', 'utf8');
  const source = await readFile('src/server.js', 'utf8');
  for (const required of ['create_organization_for_current_user', 'create_service_with_history', 'update_service_with_history', 'profile_key,status', 'security definer', 'search_path = public, pg_temp', 'revoke all on function']) assert.match(migration, new RegExp(required.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&'), 'i'));
  assert.match(source, /supabase\.signIn\(current\.user\.email, body\.currentPassword\)/);
  assert.match(source, /supabase\.rpc\('create_organization_for_current_user'/);
  assert.match(source, /supabase\.rpc\('create_service_with_history(?:_and_standard)?'/);
  assert.match(source, /supabase\.rpc\('update_service_with_history(?:_and_standard)?'/);
});

test('audit writes are server-controlled through a restricted RPC', async () => {
  const migration = await readFile('migrations/postgres/011_audit_write_guard.sql', 'utf8');
  const source = await readFile('src/server.js', 'utf8');
  for (const required of ['record_audit_event', 'security definer', 'search_path = public, pg_temp', 'revoke insert on public.audit_events from authenticated']) assert.match(migration, new RegExp(required.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&'), 'i'));
  assert.match(source, /supabase\.rpc\('record_audit_event'/);
  assert.doesNotMatch(source, /supabase\.table\('audit_events'/);
});
