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

// Parse Launch Set CSV
function parseCSV(text) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i+1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && text[i+1] === '\n') i++;
      row.push(current.trim());
      if (row.length > 1) rows.push(row);
      row = [];
      current = '';
    } else {
      current += char;
    }
  }
  if (row.length > 1) rows.push(row);
  return rows;
}

const launchCsvPath = path.resolve(rootDir, 'docs/banao-buzz-564-LAUNCH-SET.csv');
const launchCsv = fs.readFileSync(launchCsvPath, 'utf8');
const launchRows = parseCSV(launchCsv);
const launchData = launchRows.slice(1);

console.log(`Loaded ${launchData.length} Launch Set tools.`);

const readySlugs = new Set();
const hiddenSlugs = new Set();

for (const r of launchData) {
  const slug = r[2];
  const target = r[5];
  const engine = getToolDefinition(slug);

  if (target === 'HIDE-OR-BETA') {
    hiddenSlugs.add(slug);
  } else if (engine) {
    readySlugs.add(slug);
  } else {
    hiddenSlugs.add(slug);
  }
}

console.log(`Ready tools to promote: ${readySlugs.size}`);
console.log(`Hidden tools to preserve: ${hiddenSlugs.size}`);

// Read and update tools-data.ts
const toolsDataPath = path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts');
let toolsDataContent = fs.readFileSync(toolsDataPath, 'utf8');

// For each ready tool, if status is "hidden", change to "ready"
let promotedCount = 0;
for (const slug of readySlugs) {
  // Regex to match tool block with this id/slug and status: "hidden"
  const regex = new RegExp(`("id":\\s*"${slug}"[\\s\\S]*?"status":\\s*)"hidden"`, 'g');
  if (regex.test(toolsDataContent)) {
    toolsDataContent = toolsDataContent.replace(regex, `$1"ready"`);
    promotedCount++;
  }
}

console.log(`Promoted ${promotedCount} tools in tools-data.ts to 'ready'.`);
fs.writeFileSync(toolsDataPath, toolsDataContent, 'utf8');

// Also update docs/banao-buzz-564-LAUNCH-SET.csv with done = 'yes' for ready tools
const updatedLaunchLines = [];
const origLines = launchCsv.trim().split('\n');
updatedLaunchLines.push(origLines[0]); // Header

for (let i = 1; i < origLines.length; i++) {
  const line = origLines[i];
  const row = launchData[i - 1];
  const slug = row[2];
  if (readySlugs.has(slug)) {
    // Set done column
    if (line.endsWith(',')) {
      updatedLaunchLines.push(line + 'yes');
    } else if (line.endsWith('\r')) {
      updatedLaunchLines.push(line.replace(/\r$/, '') + ',yes');
    } else {
      updatedLaunchLines.push(line + ',yes');
    }
  } else {
    updatedLaunchLines.push(line);
  }
}
fs.writeFileSync(launchCsvPath, updatedLaunchLines.join('\n') + '\n', 'utf8');
console.log('Updated docs/banao-buzz-564-LAUNCH-SET.csv with completion status.');
