import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const dir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

let totalDefined = 0;
const toolIds = [];

files.forEach(file => {
  const content = fs.readFileSync(path.join(dir, file), 'utf8');
  const matches = content.match(/id:\s*['"]([^'"]+)['"]/g) || [];
  const ids = matches.map(m => m.replace(/id:\s*['"]|['"]/g, ''));
  console.log(`${file}: ${ids.length} tools`);
  totalDefined += ids.length;
  toolIds.push(...ids);
});

console.log('Total tools defined across definition files:', totalDefined);
console.log('Unique tool IDs:', new Set(toolIds).size);
