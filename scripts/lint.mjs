import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const files = readdirSync('src', { recursive: true }).filter((file) => file.endsWith('.js'));
for (const file of files) {
  const source = readFileSync(join('src', file), 'utf8');
  if (/catch\s*\{\s*\}/.test(source)) throw new Error(`empty catch in ${file}`);
  if (/password\s*[:=]\s*['"]/.test(source)) throw new Error(`plaintext password pattern in ${file}`);
}
console.log(`lint passed (${files.length} files)`);
