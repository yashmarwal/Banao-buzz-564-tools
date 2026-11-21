import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const byCat = {};
for (const t of ALL_TOOLS) {
  if (!byCat[t.categoryId]) byCat[t.categoryId] = [];
  byCat[t.categoryId].push({ id: t.id, slug: t.slug, title: t.title, status: t.status });
}

for (const [cat, tools] of Object.entries(byCat)) {
  console.log(`\n=== Category: ${cat} (${tools.length} tools) ===`);
  tools.forEach(t => {
    console.log(`  - [${t.status}] ${t.slug} : ${t.title}`);
  });
}
