import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const defsDir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const defFiles = fs.readdirSync(defsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const implementedIds = new Set();
for (const f of defFiles) {
  const content = fs.readFileSync(path.join(defsDir, f), 'utf8');
  for (const m of content.matchAll(/defineTool\([\s\S]*?id:\s*['"]([^'"]+)['"]/g)) {
    implementedIds.add(m[1]);
  }
  for (const m of content.matchAll(/slug:\s*['"]([^'"]+)['"]/g)) {
    implementedIds.add(m[1]);
  }
}

let matched = 0;
const unimpByCat = {};

for (const t of ALL_TOOLS) {
  if (implementedIds.has(t.id) || implementedIds.has(t.slug)) {
    matched++;
  } else {
    if (!unimpByCat[t.categoryId]) unimpByCat[t.categoryId] = [];
    unimpByCat[t.categoryId].push({ id: t.id, slug: t.slug, title: t.title });
  }
}

console.log(`Currently implemented: ${matched} / ${ALL_TOOLS.length} tools`);
console.log(`Needed to reach 380: ${Math.max(0, 380 - matched)} more tools\n`);

console.log('Unimplemented count by category:');
for (const [cat, list] of Object.entries(unimpByCat)) {
  console.log(`  - [${cat}]: ${list.length} tools`);
}
