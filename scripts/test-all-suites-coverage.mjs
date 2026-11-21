import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const defsDir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const defFiles = fs.readdirSync(defsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const allToolsMap = new Map();

for (const f of defFiles) {
  const mod = jiti(path.join(defsDir, f));
  for (const [key, val] of Object.entries(mod)) {
    if (Array.isArray(val)) {
      for (const item of val) {
        if (item && item.id) {
          allToolsMap.set(item.id, item);
          if (item.slug) allToolsMap.set(item.slug, item);
        }
      }
    } else if (val && typeof val === 'object' && val.id) {
      allToolsMap.set(val.id, val);
      if (val.slug) allToolsMap.set(val.slug, val);
    }
  }
}

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

let matchedInRegistry = 0;
const matchedTools = [];
const unmatchedTools = [];

for (const t of ALL_TOOLS) {
  if (allToolsMap.has(t.id) || allToolsMap.has(t.slug)) {
    matchedInRegistry++;
    matchedTools.push(t);
  } else {
    unmatchedTools.push(t);
  }
}

console.log(`Unique tools defined across all definition files: ${new Set(Array.from(allToolsMap.values())).size}`);
console.log(`Matched against ALL_TOOLS in registry: ${matchedInRegistry} / ${ALL_TOOLS.length}`);
console.log(`Unmatched remaining: ${unmatchedTools.length}`);
