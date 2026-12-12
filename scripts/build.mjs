import { mkdirSync, cpSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
cpSync('src', 'dist/src', { recursive: true });
cpSync('migrations', 'dist/migrations', { recursive: true });
console.log('build completed');
