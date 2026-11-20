import fs from 'fs';

const txt = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const ids = [...txt.matchAll(/"id":\s*"([^"]+)"/g)].map(m => m[1]);

console.log('Case:', ids.filter(x => x.includes('case')));
console.log('Contrast:', ids.filter(x => x.includes('contrast')));
console.log('Aspect:', ids.filter(x => x.includes('aspect')));
