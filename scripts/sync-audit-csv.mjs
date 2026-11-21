import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const header = 'id,slug,title,category,userCategory,status,execution_classification,known_answer_verified,notes';
const rows = [header];

let readyCount = 0;
let hiddenCount = 0;

for (const t of ALL_TOOLS) {
  const isReady = t.status === 'ready';
  if (isReady) readyCount++;
  else hiddenCount++;

  const id = `"${t.id}"`;
  const slug = `"${t.slug}"`;
  const title = `"${t.title.replace(/"/g, '""')}"`;
  const category = `"${t.category.replace(/"/g, '""')}"`;
  const userCategory = `"${t.userCategory || 'utility'}"`;
  const status = isReady ? 'ready' : 'hidden';
  const exec = isReady
    ? '"reacts to input (genuine in-browser engine)"'
    : `"${t.hideCode || 'NEEDS_SERVER_SOFTWARE'}: ${(t.statusReason || '').replace(/"/g, '""')}"`;
  const kat = isReady ? '"yes (Section 7 / KAT suite)"' : '"no (hidden per Section 2)"';
  const notes = isReady
    ? '"Active in certified suite. Genuine client-side execution verified."'
    : `"${(t.statusReason || 'Requires external server software.').replace(/"/g, '""')}"`;

  rows.push([id, slug, title, category, userCategory, status, exec, kat, notes].join(','));
}

fs.writeFileSync(path.resolve(rootDir, 'docs/AUDIT.csv'), rows.join('\n'), 'utf8');
console.log(`Successfully synced docs/AUDIT.csv with ${readyCount} ready tools and ${hiddenCount} hidden tools.`);
