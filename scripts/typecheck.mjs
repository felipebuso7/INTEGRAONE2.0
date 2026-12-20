import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const files = [
  ...readdirSync('src', { recursive: true }).filter(f => f.endsWith('.js')).map(f => join('src', f)),
  ...readdirSync('scripts').filter(f => f.endsWith('.mjs') && f !== 'typecheck.mjs').map(f => join('scripts', f))
];
for (const file of files) { const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' }); if (result.status !== 0) { process.stderr.write(result.stderr); process.exit(result.status || 1); } }
console.log(`syntax/typecheck passed (${files.length} files)`);
