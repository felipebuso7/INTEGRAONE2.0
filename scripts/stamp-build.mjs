import { writeFileSync } from 'node:fs';

const metadata = { builtAt: new Date().toISOString() };
writeFileSync(new URL('../src/build-metadata.json', import.meta.url), JSON.stringify(metadata) + '\n');
