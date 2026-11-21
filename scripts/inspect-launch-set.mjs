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
// Make sure definitions are loaded
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

const launchCsv = fs.readFileSync(path.resolve(rootDir, 'banao-buzz-564-LAUNCH-SET.csv'), 'utf8');

// Simple CSV parser for quoted lines
function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i+1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur.trim());
  return result;
}

const lines = launchCsv.trim().split('\n').slice(1);
let readyCount = 0;
let missingDefs = [];

for (const line of lines) {
  if (!line.trim()) continue;
  const cols = parseCsvLine(line);
  const group = cols[0];
  const name = cols[1];
  const slug = cols[2];
  const target = cols[5];

  const def = getToolDefinition(slug);
  if (def) {
    readyCount++;
  } else {
    missingDefs.push({ slug, name, group, target });
  }
}

console.log(`Total launch set items: ${lines.length}`);
console.log(`Defined & ready: ${readyCount}`);
console.log(`Missing definitions: ${missingDefs.length}`);
console.log('Sample missing:', missingDefs.slice(0, 15));
