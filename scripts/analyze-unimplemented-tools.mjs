import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

const untrackedFiles = [
  'packages/tool-engines/src/engines/definitions/math-science.ts',
  'packages/tool-engines/src/engines/definitions/home-diy.ts',
  'packages/tool-engines/src/engines/definitions/electronics.ts',
  'packages/tool-engines/src/engines/definitions/web-design.ts',
  'packages/tool-engines/src/engines/definitions/network-security.ts'
];

const implementedSlugs = new Set();
for (const f of untrackedFiles) {
  const content = fs.readFileSync(path.resolve(rootDir, f), 'utf8');
  for (const m of content.matchAll(/id:\s*['"]([^'"]+)['"]/g)) {
    implementedSlugs.add(m[1]);
  }
}

const unimpByCat = {};

for (const t of ALL_TOOLS) {
  if (getToolDefinition(t.slug) || getToolDefinition(t.id) || implementedSlugs.has(t.slug) || implementedSlugs.has(t.id)) {
    continue;
  }
  if (!unimpByCat[t.categoryId]) unimpByCat[t.categoryId] = [];
  unimpByCat[t.categoryId].push({ id: t.id, slug: t.slug, title: t.title });
}

console.log('Unimplemented tools by category:');
for (const [cat, tools] of Object.entries(unimpByCat)) {
  console.log(`\n=== [${cat}] (${tools.length} tools) ===`);
  tools.forEach(t => console.log(`  - ${t.slug} | ${t.title}`));
}
