import fs from 'fs';

const txt = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const cats = {};
const regex = /"id":\s*"([^"]+)",\s*"slug":\s*"([^"]+)",\s*"status":\s*"([^"]+)"[\s\S]*?"categoryId":\s*"([^"]+)"/g;

let match;
while ((match = regex.exec(txt)) !== null) {
  const [_, id, slug, status, cat] = match;
  if (!cats[cat]) cats[cat] = { total: 0, ready: 0, tools: [] };
  cats[cat].total++;
  if (status === 'ready') {
    cats[cat].ready++;
    cats[cat].tools.push(id);
  }
}

console.log(cats);
