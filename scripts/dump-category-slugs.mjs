import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const cat = process.argv[2];
const tools = ALL_TOOLS.filter(t => !cat || t.categoryId === cat);
console.log(`Found ${tools.length} tools for category ${cat || 'ALL'}:`);
tools.forEach(t => {
  console.log(`{ id: '${t.id}', slug: '${t.slug}', title: '${t.title.replace(/'/g, "\\'")}' },`);
});
