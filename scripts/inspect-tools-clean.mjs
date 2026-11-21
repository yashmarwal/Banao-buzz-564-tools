import fs from 'fs';

const content = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');

// Match each tool object block
const toolBlocks = content.split(/\n\s*\{\s*\n\s*"id":/);
console.log('Total tool blocks found:', toolBlocks.length - 1);

const allTools = [];
for (let i = 1; i < toolBlocks.length; i++) {
  const block = toolBlocks[i];
  const idMatch = block.match(/^\s*"([^"]+)"/);
  const catMatch = block.match(/"categoryId":\s*"([^"]+)"/);
  const titleMatch = block.match(/"title":\s*"([^"]+)"/);
  const statusMatch = block.match(/"status":\s*"([^"]+)"/);
  if (idMatch && catMatch) {
    allTools.push({
      id: idMatch[1],
      categoryId: catMatch[1],
      title: titleMatch ? titleMatch[1] : idMatch[1],
      status: statusMatch ? statusMatch[1] : 'unknown'
    });
  }
}

console.log('Parsed tools count:', allTools.length);

// Now load registered IDs from count-ready-candidate-tools.mjs logic
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const jiti = require('jiti')(import.meta.url, { esmResolve: true });
const { CORE_TOOL_DEFINITIONS } = jiti('../packages/tool-engines/src/engines/definitions/index.ts');

const registeredKeys = new Set(Object.keys(CORE_TOOL_DEFINITIONS));
console.log('Total registered keys in CORE_TOOL_DEFINITIONS:', registeredKeys.size);

const readyCandidates = [];
const missing = [];

for (const tool of allTools) {
  if (registeredKeys.has(tool.id)) {
    readyCandidates.push(tool);
  } else {
    missing.push(tool);
  }
}

console.log('Already implemented & registered in registry:', readyCandidates.length);
console.log('Unimplemented tools in registry:', missing.length);

const byCat = {};
for (const m of missing) {
  byCat[m.categoryId] = byCat[m.categoryId] || [];
  byCat[m.categoryId].push(m);
}

for (const [cat, list] of Object.entries(byCat)) {
  console.log(`\n=== ${cat} (${list.length}) ===`);
  list.slice(0, 10).forEach(t => console.log(`  '${t.id}', // ${t.title}`));
}
