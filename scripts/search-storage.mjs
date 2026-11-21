import fs from 'node:fs';

const content = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const searches = ['storage', 'bandwidth', 'byte', 'converter'];

for (const s of searches) {
  const matches = [];
  const regex = new RegExp(`"id":\\s*"([^"]*${s}[^"]*)"`, 'gi');
  let m;
  while ((m = regex.exec(content)) !== null) {
    matches.push(m[1]);
  }
  console.log(`${s} -> ${matches.join(', ')}`);
}
