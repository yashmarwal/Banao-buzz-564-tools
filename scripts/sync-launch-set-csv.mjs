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

const csvLines = fs.readFileSync(path.resolve(rootDir, 'banao-buzz-564-LAUNCH-SET.csv'), 'utf8').split('\n');
const outLines = [csvLines[0]];

for (let i = 1; i < csvLines.length; i++) {
  const line = csvLines[i].trim();
  if (!line) continue;
  
  const matches = line.match(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g);
  if (!matches || matches.length < 3) {
    outLines.push(line);
    continue;
  }
  const cleanCols = matches.map(m => m.replace(/^,/, '').replace(/^"/, '').replace(/"$/, '').replace(/""/g, '"').trim());
  const slug = cleanCols[2];
  const t = toolMap.get(slug);

  const statusText = t?.status === 'ready' ? 'yes (ready)' : `hidden (${t?.hideCode || 'NEEDS_SERVER_SOFTWARE'})`;
  
  // Replace or append the last column
  // Let's rebuild the line with proper quotes
  const cols = cleanCols.slice(0, 7);
  cols.push(statusText);
  const formattedLine = cols.map(c => c.includes(',') || c.includes('"') || c.includes('\n') ? `"${c.replace(/"/g, '""')}"` : c).join(',');
  outLines.push(formattedLine);
}

fs.writeFileSync(path.resolve(rootDir, 'banao-buzz-564-LAUNCH-SET.csv'), outLines.join('\n'), 'utf8');
console.log('Successfully updated banao-buzz-564-LAUNCH-SET.csv');
