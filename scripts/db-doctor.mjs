import { spawnSync } from 'node:child_process';
import './load-project-env.mjs';

const configuredRef = process.env.SUPABASE_PROJECT_REF || '';
const configuredUrl = process.env.SUPABASE_URL || '';
const urlRef = configuredUrl.match(/^https?:\/\/([a-z0-9]+)\.supabase\.co\/?$/i)?.[1] || '';

console.log(`SUPABASE_PROJECT_REF=${configuredRef || 'AUSENTE'}`);
console.log(`SUPABASE_URL=${configuredUrl ? 'CONFIGURADA' : 'AUSENTE'}`);
if (!configuredRef || !configuredUrl) {
  console.error('DIAGNOSTICO_BLOQUEADO — SUPABASE_PROJECT_REF e SUPABASE_URL são obrigatórios.');
  process.exitCode = 2;
}
if (configuredRef && urlRef && configuredRef !== urlRef) {
  console.error(`PROJETO_INCONSISTENTE — ref=${configuredRef}; host=${urlRef}.`);
  process.exitCode = 2;
}

const command = process.platform === 'win32' ? 'cmd.exe' : 'npx';
const args = process.platform === 'win32'
  ? ['/d', '/s', '/c', 'npx --yes supabase projects list']
  : ['--yes', 'supabase', 'projects', 'list'];
const cli = spawnSync(command, args, {
  cwd: process.cwd(), encoding: 'utf8', timeout: 30000,
});
const raw = cli.stdout || '';
if (cli.error || !raw) {
  const output = `${raw}\n${cli.stderr || ''}`;
  console.error('SUPABASE_CLI=INDISPONIVEL_OU_NAO_AUTENTICADA');
  console.error(`CLI_DETALHE=${output.replace(/\s+/g, ' ').trim().slice(0, 300) || cli.error?.message || 'sem saída'}`);
  process.exitCode = 2;
  process.exit();
}

const jsonStart = raw.lastIndexOf('{"projects"');
if (jsonStart < 0) {
  console.error('SUPABASE_CLI=RESPOSTA_NAO_INTERPRETAVEL');
  process.exitCode = 2;
  process.exit();
}
let projects;
try { projects = JSON.parse(raw.slice(jsonStart)).projects || []; }
catch { console.error('SUPABASE_CLI=JSON_INVALIDO'); process.exitCode = 2; process.exit(); }

const accessible = projects.find((project) => project.ref === configuredRef);
console.log(`SUPABASE_CLI=AUTENTICADA`);
console.log(`PROJETOS_ACESSIVEIS=${projects.map((project) => project.ref).join(',') || 'nenhum'}`);
if (!accessible) {
  console.error(`PROJETO_CONFIGURADO_NAO_ACESSIVEL — ${configuredRef || 'ref ausente'} não aparece na sessão autenticada.`);
  console.error('AÇÃO_EXTERNA_UNICA — autenticar o CLI na conta que possui o projeto configurado ou corrigir SUPABASE_PROJECT_REF/SUPABASE_URL após confirmar o ambiente correto.');
  process.exitCode = 2;
} else {
  console.log(`PROJETO_CONFIRMADO=${accessible.ref}`);
  console.log(`PROJETO_STATUS=${accessible.status || 'desconhecido'}`);
}
