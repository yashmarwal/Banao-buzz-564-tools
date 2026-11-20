import fs from 'fs';

const txt = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const runnerTxt = fs.readFileSync('packages/tool-engines/src/runner.ts', 'utf8');

// Find all tools in each category
const catTools = {};
const regex = /"id":\s*"([^"]+)",\s*"slug":\s*"([^"]+)"[\s\S]*?"categoryId":\s*"([^"]+)"/g;

let match;
while ((match = regex.exec(txt)) !== null) {
  const [_, id, slug, cat] = match;
  if (!catTools[cat]) catTools[cat] = [];
  catTools[cat].push({ id, slug });
}

for (const cat of ['audio-video', 'local-ai-ocr', 'p2p-interactive', 'data-analytics-sql-spreadsheets']) {
  console.log(`\n=== Category: ${cat} ===`);
  console.log(catTools[cat]?.map(t => t.slug));
}
