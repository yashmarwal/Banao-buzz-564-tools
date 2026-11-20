import fs from 'fs';

const content = fs.readFileSync('docs/banao-buzz-564-LAUNCH-SET.csv', 'utf8');
const lines = content.trim().split('\n');
const header = lines[0];

const tools = [];
for (let i = 1; i < lines.length; i++) {
  // Simple CSV parser supporting quotes
  const row = lines[i];
  const parts = [];
  let inQuotes = false;
  let current = '';
  for (let j = 0; j < row.length; j++) {
    const c = row[j];
    if (c === '"') {
      if (inQuotes && row[j + 1] === '"') {
        current += '"';
        j++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      parts.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  parts.push(current.trim());

  tools.push({
    index: i,
    group: parts[0],
    name: parts[1],
    slug: parts[2],
    status: parts[3],
    known_bug: parts[4],
    target: parts[5],
    real_meaning: parts[6],
    done: parts[7]
  });
}

console.log('Parsed tools count:', tools.length);
const byGroup = {};
const byTarget = {};
for (const t of tools) {
  byGroup[t.group] = (byGroup[t.group] || 0) + 1;
  byTarget[t.target] = (byTarget[t.target] || 0) + 1;
}

console.log('By Group:', byGroup);
console.log('By Target:', byTarget);

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const engines = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));
const registry = jiti(path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts'));
const toolsData = registry.ALL_TOOLS || [];
const toolMap = new Map(toolsData.map(t => [t.id, t]));

console.log('\nChecking tool engine & registry status...');
let registered = 0;
let missing = 0;
const missingList = [];
const readyInRegistry = [];
const hiddenInRegistry = [];

const { getToolDefinition } = engines;

for (const t of tools) {
  const eng = getToolDefinition(t.slug);
  const regTool = toolMap.get(t.slug);
  if (eng) {
    registered++;
  } else {
    missing++;
    missingList.push(t);
  }
  if (regTool) {
    if (regTool.status === 'ready') readyInRegistry.push(t.slug);
    else hiddenInRegistry.push(t.slug);
  }
}

console.log(`Registered engines: ${registered}, Missing engines: ${missing}`);
console.log(`In Registry -> Ready: ${readyInRegistry.length}, Hidden: ${hiddenInRegistry.length}`);
console.log('\nMissing tools breakdown:');
missingList.forEach(m => {
  console.log(`- [${m.target}] [${m.group}] ${m.name} (${m.slug})`);
});


