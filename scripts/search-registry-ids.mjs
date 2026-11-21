import fs from 'node:fs';

const content = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');

const searches = ['pixel', 'dpi', 'ping', 'jitter', 'latency', 'dnd', 'point-buy', 'ability', 'stopwatch', 'lap', 'timer', 'battery', 'license-auditor', 'post-mortem', 'chroma'];

for (const s of searches) {
  const matches = [];
  const regex = new RegExp(`"id":\\s*"([^"]*${s}[^"]*)"`, 'gi');
  let m;
  while ((m = regex.exec(content)) !== null) {
    matches.push(m[1]);
  }
  if (matches.length > 0) {
    console.log(`${s} -> ${matches.join(', ')}`);
  }
}
