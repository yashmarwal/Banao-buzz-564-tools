import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const toolMap = new Map(ALL_TOOLS.map(t => [t.id, t]));
for (const t of ALL_TOOLS) {
  if (t.slug) toolMap.set(t.slug, t);
}

const csvContent = fs.readFileSync(path.resolve(rootDir, 'banao-buzz-564-LAUNCH-SET.csv'), 'utf8');
const lines = csvContent.split('\n');

let launchReady = 0;
let launchHidden = 0;
const launchHiddenReasons = {};
const missingInRegistry = [];

for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  
  // Parse CSV line handling quotes
  const matches = line.match(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g);
  if (!matches || matches.length < 3) continue;
  
  const cleanCols = matches.map(m => m.replace(/^,/, '').replace(/^"/, '').replace(/"$/, '').replace(/""/g, '"').trim());
  const slug = cleanCols[2];
  const target = cleanCols[5];

  const t = toolMap.get(slug);
  if (!t) {
    missingInRegistry.push({ slug, line: i + 1 });
  } else {
    if (t.status === 'ready') {
      launchReady++;
    } else {
      launchHidden++;
      launchHiddenReasons[t.hideCode] = (launchHiddenReasons[t.hideCode] || 0) + 1;
    }
  }
}

console.log(`Launch Set Total Checked: ${launchReady + launchHidden}`);
console.log(`  Ready: ${launchReady}`);
console.log(`  Hidden: ${launchHidden}`);
console.log('Hidden reasons:', launchHiddenReasons);
if (missingInRegistry.length > 0) {
  console.log('Missing in registry:', missingInRegistry);
}
