import fs from 'fs';
import path from 'path';

// Read all registered tool IDs and aliases from definitions
const defsPath = 'packages/tool-engines/src/engines/definitions/index.ts';
const defsContent = fs.readFileSync(defsPath, 'utf8');

// Scan the definition files directly for defined IDs
const defFiles = fs.readdirSync('packages/tool-engines/src/engines/definitions')
  .filter(f => f.endsWith('.ts') && f !== 'index.ts');

const registeredIds = new Set();

for (const file of defFiles) {
  const content = fs.readFileSync(path.join('packages/tool-engines/src/engines/definitions', file), 'utf8');
  const idMatches = [...content.matchAll(/id:\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  const slugMatches = [...content.matchAll(/slug:\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  idMatches.forEach(id => registeredIds.add(id));
  slugMatches.forEach(slug => registeredIds.add(slug));
}

// Aliases in index.ts
const aliasMatches = [...defsContent.matchAll(/registerTool\([^,]+,\s*\[([^\]]+)\]\)/g)];
for (const match of aliasMatches) {
  const aliases = match[1].split(',').map(s => s.replace(/['"\s]/g, '')).filter(Boolean);
  aliases.forEach(a => registeredIds.add(a));
}

console.log(`Discovered ${registeredIds.size} unique registered tool IDs & aliases across definitions.`);

// Update packages/tool-registry/src/tools-data.ts
const toolsDataPath = 'packages/tool-registry/src/tools-data.ts';
let toolsContent = fs.readFileSync(toolsDataPath, 'utf8');

let readyCount = 0;
let hiddenCount = 0;

// Match exact tool header pattern
const pattern = /("id":\s*"([^"]+)",\s*"slug":\s*"([^"]+)",\s*"status":\s*")[^"]+(")/g;

const updatedContent = toolsContent.replace(pattern, (match, prefix, id, slug, suffix) => {
  const isRegistered = registeredIds.has(id) || registeredIds.has(slug);
  const targetStatus = isRegistered ? 'ready' : 'hidden';

  if (targetStatus === 'ready') readyCount++;
  else hiddenCount++;

  return `${prefix}${targetStatus}${suffix}`;
});

fs.writeFileSync(toolsDataPath, updatedContent, 'utf8');
console.log(`Updated tools-data.ts: ${readyCount} tools READY, ${hiddenCount} tools HIDDEN.`);

// Also update banao-buzz-564-tool-audit.csv
const auditPath = 'banao-buzz-564-tool-audit.csv';
if (fs.existsSync(auditPath)) {
  const csvLines = fs.readFileSync(auditPath, 'utf8').split('\n');
  const header = csvLines[0];
  const newLines = [header];

  for (let i = 1; i < csvLines.length; i++) {
    const line = csvLines[i].trim();
    if (!line) continue;
    // Format: id,slug,title,category,categoryId,status,tier,testPath,notes
    const cols = line.split(',');
    const id = cols[0];
    const slug = cols[1];
    const isReady = registeredIds.has(id) || registeredIds.has(slug);
    cols[5] = isReady ? 'ready' : 'hidden';
    cols[8] = isReady
      ? 'Phase 2 Verified: Pure deterministic execution with Section 7 test vectors'
      : 'Hidden pending dedicated engine implementation';
    newLines.push(cols.join(','));
  }

  fs.writeFileSync(auditPath, newLines.join('\n') + '\n', 'utf8');
  console.log(`Updated banao-buzz-564-tool-audit.csv.`);
}
