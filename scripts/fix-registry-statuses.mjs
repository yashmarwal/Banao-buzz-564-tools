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

const readySlugs = new Set();
const hiddenSlugs = new Set();

for (const r of launchData) {
  const slug = r[2];
  const target = r[5];
  const engine = getToolDefinition(slug);

  if (target === 'HIDE-OR-BETA' || !engine) {
    hiddenSlugs.add(slug);
  } else {
    readySlugs.add(slug);
  }
}

console.log(`Target: ${readySlugs.size} ready, ${hiddenSlugs.size} hidden.`);

// Safely update tools-data.ts object by object using JSON or structured block replacement
const toolsDataPath = path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts');
const rawContent = fs.readFileSync(toolsDataPath, 'utf8');

// The file starts with: import type { ToolItem } from '@banao/shared-types';\n\nexport const ALL_TOOLS: ToolItem[] = [
// followed by JSON array format.
// Let's parse each item block between { and }
const prefix = "import type { ToolItem } from '@banao/shared-types';\n\nexport const ALL_TOOLS: ToolItem[] = ";

// We can extract the array JSON string between the first [ and the last ];
const eqBracket = rawContent.indexOf('= [');
const firstBracket = eqBracket + 2;
const lastBracket = rawContent.lastIndexOf('];');
const arrayStr = rawContent.substring(firstBracket, lastBracket + 1);
const suffix = rawContent.substring(lastBracket + 2);
const tools = JSON.parse(arrayStr);

let markedReady = 0;
let markedHidden = 0;

for (const tool of tools) {
  if (tool.id === 'roman-numerals-numbers-to-words-converters') {
    tool.defaultSampleInput = '1420';
    if (tool.parameters?.[0]) tool.parameters[0].defaultValue = '1420';
    if (tool.inputs?.[0]) tool.inputs[0].defaultValue = '1420';
  }
  if (readySlugs.has(tool.id) || readySlugs.has(tool.slug)) {
    tool.status = 'ready';
    markedReady++;
  } else {
    // Must remain hidden!
    tool.status = 'hidden';
    markedHidden++;
  }
}

console.log(`Updated ALL_TOOLS array: ${markedReady} ready, ${markedHidden} hidden.`);

const newContent = `${prefix}${JSON.stringify(tools, null, 2)};${suffix}`;
fs.writeFileSync(toolsDataPath, newContent, 'utf8');
console.log('Successfully wrote clean tools-data.ts!');

