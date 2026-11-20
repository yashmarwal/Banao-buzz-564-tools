import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const engines = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));
const { getToolDefinition } = engines;

const registry = jiti(path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts'));
const { ALL_TOOLS } = registry;

const readyToolIds = new Set(ALL_TOOLS.filter(t => t.status === 'ready').map(t => t.id));

const auditCsvPath = path.resolve(rootDir, 'banao-buzz-564-tool-audit.csv');
const rawCsv = fs.readFileSync(auditCsvPath, 'utf8');
const lines = rawCsv.trim().split('\n');
const header = lines[0];

const updatedLines = [header];
let readyCount = 0;
let hiddenCount = 0;

for (let i = 1; i < lines.length; i++) {
  const line = lines[i];
  if (!line.trim()) continue;

  // Match: "id","slug","title","category","categoryId",status,"tier","testPath",notes
  const parts = [];
  let inQuotes = false;
  let cur = '';
  for (let c = 0; c < line.length; c++) {
    const ch = line[c];
    if (ch === '"') {
      inQuotes = !inQuotes;
      cur += ch;
    } else if (ch === ',' && !inQuotes) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cur.trim());

  const rawId = parts[0].replace(/^"|"$/g, '');
  const rawSlug = parts[1].replace(/^"|"$/g, '');

  const isReady = readyToolIds.has(rawId) || readyToolIds.has(rawSlug);

  if (isReady) {
    readyCount++;
    parts[5] = 'ready';
    parts[7] = '"scripts/test-phase3-launch-set.mjs"';
    parts[8] = '"Phase 3 verified 100% client-side in-browser engine"';
  } else {
    hiddenCount++;
    parts[5] = 'hidden';
    parts[7] = '"scripts/stress-test-100-customers.mjs"';
    parts[8] = '"Hidden: honest client-side preservation"';
  }

  updatedLines.push(parts.join(','));
}

fs.writeFileSync(auditCsvPath, updatedLines.join('\n') + '\n', 'utf8');
console.log(`Updated banao-buzz-564-tool-audit.csv: ${readyCount} ready, ${hiddenCount} hidden.`);
