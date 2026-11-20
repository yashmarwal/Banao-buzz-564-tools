import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const csvPath = path.resolve(rootDir, 'banao-buzz-564-tool-audit.csv');
const toolsDataPath = path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts');

const csvContent = fs.readFileSync(csvPath, 'utf-8');
const lines = csvContent.split('\n').filter(Boolean).slice(1);

const statusMap = new Map();
for (const line of lines) {
  const matches = line.match(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g);
  if (matches && matches.length >= 6) {
    const clean = (s) => s.replace(/^,?"?|"$/g, '').replace(/""/g, '"');
    const slug = clean(matches[1]);
    const status = clean(matches[5]);
    statusMap.set(slug, status);
  }
}

console.log(`Parsed ${statusMap.size} statuses from audit CSV.`);

let toolsCode = fs.readFileSync(toolsDataPath, 'utf-8');

// For each tool, find `"slug": "${slug}",` and insert `"status": "${status}",`
let updatedCount = 0;
for (const [slug, status] of statusMap.entries()) {
  const target = `"slug": "${slug}",`;
  if (toolsCode.includes(target)) {
    // Check if status is already present right after slug
    const alreadyHasStatus = new RegExp(`"slug":\\s*"${slug}",\\s*"status":`);
    if (!alreadyHasStatus.test(toolsCode)) {
      toolsCode = toolsCode.replace(target, `"slug": "${slug}",\n    "status": "${status}",`);
      updatedCount++;
    }
  }
}

fs.writeFileSync(toolsDataPath, toolsCode, 'utf-8');
console.log(`Applied status to ${updatedCount} tools in tools-data.ts.`);
