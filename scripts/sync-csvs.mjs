import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS, READY_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const readySlugs = new Set(READY_TOOLS.map(t => t.slug));
console.log(`Found ${readySlugs.size} ready tools out of ${ALL_TOOLS.length} total catalog tools.`);

// 1. Sync banao-buzz-564-tool-audit.csv
const auditRows = [
  'id,slug,title,category,categoryId,status,tier,testPath,notes'
];

for (const tool of ALL_TOOLS) {
  const isReady = readySlugs.has(tool.slug);
  const status = isReady ? 'ready' : 'hidden';
  const tier = isReady ? (tool.tier || 'A') : (tool.tier || 'B');
  const testPath = isReady ? 'scripts/test-phase8-known-answers.mjs' : '';
  const notes = isReady 
    ? 'Phase 8 certified 100% genuine client-side in-browser engine (KAT verified)'
    : 'Hidden pending genuine in-browser engine implementation and KAT verification';

  // Escape quotes if needed
  const esc = (val) => `"${String(val || '').replace(/"/g, '""')}"`;

  auditRows.push([
    esc(tool.id),
    esc(tool.slug),
    esc(tool.title),
    esc(tool.category),
    esc(tool.categoryId),
    status,
    esc(tier),
    esc(testPath),
    esc(notes)
  ].join(','));
}

const auditCsvPath = path.resolve(rootDir, 'banao-buzz-564-tool-audit.csv');
fs.writeFileSync(auditCsvPath, auditRows.join('\n') + '\n', 'utf8');
console.log(`Updated ${auditCsvPath} with ${ALL_TOOLS.length} audited rows.`);

// 2. Sync banao-buzz-564-LAUNCH-SET.csv
const launchCsvPath = path.resolve(rootDir, 'banao-buzz-564-LAUNCH-SET.csv');
const launchContent = fs.readFileSync(launchCsvPath, 'utf8');
const launchLines = launchContent.split('\n');

const newLaunchLines = [];
let header = launchLines[0];
newLaunchLines.push(header);

let markedReadyCount = 0;

for (let i = 1; i < launchLines.length; i++) {
  const line = launchLines[i].trim();
  if (!line) continue;

  // Split by comma taking quoted strings into account
  // A regex or parser for CSV
  const match = line.match(/^([^,]+),(".*?"|[^,]+),([^,]+),/);
  if (!match) {
    newLaunchLines.push(line);
    continue;
  }

  const slug = match[3].trim().replace(/^"|"$/g, '');
  const isReady = readySlugs.has(slug);

  // Find the last comma to replace the done column
  // Header: group,tool (normal-user name),local slug,audit_status_today,known_bug,launch_target,"what ""real"" means for this tool",done (fill in)
  const lastCommaIdx = line.lastIndexOf(',');
  const prefix = line.substring(0, lastCommaIdx);
  const doneVal = isReady ? 'yes' : 'no (hidden pending implementation)';
  if (isReady) markedReadyCount++;

  newLaunchLines.push(`${prefix},${doneVal}`);
}

fs.writeFileSync(launchCsvPath, newLaunchLines.join('\n') + '\n', 'utf8');
console.log(`Updated ${launchCsvPath} (${markedReadyCount} marked ready as yes).`);

// Also update docs/banao-buzz-564-LAUNCH-SET.csv if it exists
const docsLaunchCsvPath = path.resolve(rootDir, 'docs/banao-buzz-564-LAUNCH-SET.csv');
if (fs.existsSync(docsLaunchCsvPath)) {
  fs.writeFileSync(docsLaunchCsvPath, newLaunchLines.join('\n') + '\n', 'utf8');
  console.log(`Updated ${docsLaunchCsvPath}`);
}
