import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { projectRoot } from './load-project-env.mjs';

const envExample = resolve(projectRoot, '.env.example');
const names = [...readFileSync(envExample, 'utf8').matchAll(/^\s*([A-Z][A-Z0-9_]*)\s*=/gm)].map((match) => match[1]);
const localValues = new Map();
for (const file of ['.env.local', '.env.e2e.local']) {
  const absolute = resolve(projectRoot, file);
  if (!existsSync(absolute)) continue;
  for (const line of readFileSync(absolute, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && match[2]) localValues.set(match[1], true);
  }
}
const tools = ['docker', 'docker-compose', 'psql', 'pg_isready', 'supabase'];
console.log(`root=${projectRoot}`);
console.log(`env.example=${existsSync(envExample) ? 'PRESENTE' : 'AUSENTE'}`);
for (const name of names) console.log(`${name}=${process.env[name] || localValues.has(name) ? 'CONFIGURADA' : 'AUSENTE'}`);
console.log(`DATABASE_URL=${process.env.DATABASE_URL ? 'CONFIGURADA (opcional)' : 'NÃO CONFIGURADA (modo REST)'}`);
for (const tool of tools) { try { execFileSync(process.platform === 'win32' ? 'where.exe' : 'which', [tool], { stdio: 'ignore' }); console.log(`${tool}=DISPONIVEL`); } catch { console.log(`${tool}=AUSENTE`); } }
for (const name of ['SUPABASE_URL', 'SUPABASE_ANON_KEY']) if (!process.env[name]) { console.error(`CONFIGURAÇÃO INVÁLIDA — ${name} ausente.`); process.exit(2); }
const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/organizations?select=id&limit=1`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}` } });
console.log(JSON.stringify({ status: response.status, ok: response.ok, rows: response.ok ? (await response.json()).length : undefined }));
if (!response.ok) { console.error('REST_STATUS=ERRO'); process.exitCode = 1; } else console.log('REST_STATUS=CONECTADO');
