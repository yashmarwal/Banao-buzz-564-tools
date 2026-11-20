import fs from 'fs';

const content = fs.readFileSync('docs/banao-buzz-564-LAUNCH-SET.csv', 'utf8');
const lines = content.trim().split('\n');
const toolsTxt = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');

const readySlugs = new Set();
const readyMatches = [...toolsTxt.matchAll(/"slug":\s*"([^"]+)",\s*"status":\s*"ready"/g)];
for (const m of readyMatches) {
  readySlugs.add(m[1]);
}

console.log('Total ready in tools-data.ts:', readySlugs.size);

const launchTools = [];
for (let i = 1; i < lines.length; i++) {
  const row = lines[i];
  const parts = [];
  let inQuotes = false;
  let current = '';
  for (let j = 0; j < row.length; j++) {
    const c = row[j];
    if (c === '"') {
      if (inQuotes && row[j + 1] === '"') {
        current += '"';
        j++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      parts.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  parts.push(current.trim());
  launchTools.push({
    group: parts[0],
    name: parts[1],
    slug: parts[2],
    target: parts[5],
    isReady: readySlugs.has(parts[2])
  });
}

const readyLaunch = launchTools.filter(t => t.isReady);
const notReadyLaunch = launchTools.filter(t => !t.isReady);

console.log('Launch Set tools currently ready:', readyLaunch.length);
console.log('Launch Set tools not ready yet:', notReadyLaunch.length);
console.log('\nNot ready by group:');
const notReadyByGroup = {};
for (const t of notReadyLaunch) {
  notReadyByGroup[t.group] = (notReadyByGroup[t.group] || 0) + 1;
}
console.log(notReadyByGroup);
console.log('\nNot ready list:');
console.log(notReadyLaunch.map(t => `${t.group} | ${t.slug} | ${t.target} | ${t.name}`).join('\n'));
