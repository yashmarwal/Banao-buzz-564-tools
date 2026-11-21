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

const byCat = {};
let totalMatched = 0;

for (const t of ALL_TOOLS) {
  const def = getToolDefinition(t.slug) || getToolDefinition(t.id);
  const matched = !!def;
  if (matched) totalMatched++;
  if (!byCat[t.categoryId]) byCat[t.categoryId] = { matched: 0, total: 0, missing: [] };
  byCat[t.categoryId].total++;
  if (matched) {
    byCat[t.categoryId].matched++;
  } else {
    byCat[t.categoryId].missing.push(t.slug);
  }
}

console.log(`Total matched tools: ${totalMatched} / ${ALL_TOOLS.length}`);
for (const [cat, data] of Object.entries(byCat)) {
  console.log(`[${cat}]: ${data.matched} / ${data.total} matched`);
  if (data.missing.length > 0 && data.missing.length <= 15) {
    console.log(`   Missing: ${data.missing.join(', ')}`);
  }
}
