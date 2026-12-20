import { mkdirSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
mkdirSync('dist', { recursive: true });
cpSync('src', 'dist/src', { recursive: true });
cpSync('migrations', 'dist/migrations', { recursive: true });
cpSync('public/brand', 'dist/public/brand', { recursive: true });
execFileSync(process.execPath, ['--env-file-if-exists=.env.local', '--test', 'tests/browser-entry.test.mjs'], {
  env: { ...process.env, IO_TEST_DIST: '1' },
  stdio: 'inherit'
});
console.log('build completed');
