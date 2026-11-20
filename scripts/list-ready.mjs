import fs from 'fs';

const txt = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const ready = [...txt.matchAll(/"id":\s*"([^"]+)",\s*"slug":\s*"[^"]+",\s*"status":\s*"ready"/g)].map(m => m[1]);
console.log('Total ready:', ready.length);
console.log(ready);
