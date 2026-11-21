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
          allToolsMap.set(item.id, { file: f, tool: item });
        }
      }
    } else if (val && typeof val === 'object' && val.id) {
      allToolsMap.set(val.id, { file: f, tool: val });
    }
  }
}

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const registryIds = new Set(ALL_TOOLS.map(t => t.id));
const registrySlugs = new Set(ALL_TOOLS.map(t => t.slug));

const unmatchedDefined = [];
for (const [id, entry] of allToolsMap.entries()) {
  if (!registryIds.has(id) && !registrySlugs.has(id) && !registryIds.has(entry.tool.slug) && !registrySlugs.has(entry.tool.slug)) {
    unmatchedDefined.push({ id, slug: entry.tool.slug, title: entry.tool.title, file: entry.file });
  }
}

console.log('Defined tools not matching registry:', unmatchedDefined.length);
for (const u of unmatchedDefined) {
  console.log(`  id: '${u.id}', slug: '${u.slug}', file: '${u.file}', title: '${u.title}'`);
  // Try to find closest match in registry
  const close = ALL_TOOLS.filter(t => t.id.includes(u.id.substring(0, 8)) || t.title.toLowerCase().includes(u.title.toLowerCase().substring(0, 10)));
  if (close.length > 0) {
    console.log(`    -> Possible registry match: '${close[0].id}' (${close[0].title})`);
  }
}
