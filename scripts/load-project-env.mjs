import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(projectRoot, '.env.local');
if (typeof process.loadEnvFile === 'function') {
  try { process.loadEnvFile(envPath); } catch (cause) { if (cause.code !== 'ENOENT') throw new Error(`Não foi possível carregar .env.local na raiz do projeto: ${cause.message}`); }
}
export { projectRoot, envPath };
