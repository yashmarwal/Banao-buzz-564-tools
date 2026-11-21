import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS, READY_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

// Scan definition files for defined tool IDs
const defsDir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const defFiles = fs.readdirSync(defsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const definedIds = new Map(); // id -> file

for (const file of defFiles) {
  const content = fs.readFileSync(path.join(defsDir, file), 'utf8');
  // Match export const ... = defineTool({ id: '...' })
  const regex = /defineTool\(\s*\{[\s\S]*?id:\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    definedIds.set(m[1], file);
  }
}

console.log(`Found ${definedIds.size} defineTool implementations in definitions/*.ts`);

// Check how many of ALL_TOOLS have defined implementations
const matched = [];
const unmatched = [];

for (const tool of ALL_TOOLS) {
  if (definedIds.has(tool.id) || definedIds.has(tool.slug)) {
    matched.push(tool);
  } else {
    unmatched.push(tool);
  }
}

console.log(`Matched with ALL_TOOLS: ${matched.length} tools`);
console.log(`Unmatched with ALL_TOOLS: ${unmatched.length} tools`);

// Breakdown matched by category
const catBreakdown = {};
for (const t of matched) {
  catBreakdown[t.categoryId] = (catBreakdown[t.categoryId] || 0) + 1;
}
console.log('Matched breakdown by category:', JSON.stringify(catBreakdown, null, 2));

// Check Launch Set tools
const launchCsv = fs.readFileSync(path.resolve(rootDir, 'banao-buzz-564-LAUNCH-SET.csv'), 'utf8');
const launchLines = launchCsv.split('\n').filter(Boolean).slice(1);
const launchSlugs = launchLines.map(l => {
  const m = l.match(/^([^,]+),(".*?"|[^,]+),([^,]+),/);
  return m ? m[3].trim().replace(/^"|"$/g, '') : null;
}).filter(Boolean);

console.log(`Launch set has ${launchSlugs.length} tools.`);
const launchMatched = launchSlugs.filter(s => definedIds.has(s));
console.log(`Launch set tools with defined implementations: ${launchMatched.length} / ${launchSlugs.length}`);
