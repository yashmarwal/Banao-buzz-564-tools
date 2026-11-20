import fs from 'fs';

const txt = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const ids = [...txt.matchAll(/"id":\s*"([^"]+)"/g)].map(m => m[1]);

const query = (pat) => ids.filter(x => x.toLowerCase().includes(pat.toLowerCase()));

console.log(JSON.stringify({
  roi: query('roi'),
  gpa: query('gpa'),
  fraction: query('fraction'),
  commission: query('commission'),
  bmr: query('bmr'),
  distance: query('great-circle'),
  base64: query('base64'),
  hash: query('hash'),
  qr: query('qr-code'),
  barcode: query('barcode'),
  mouse: query('mouse-polling'),
  refresh: query('refresh-rate'),
  keyboard: query('keyboard'),
  storage: query('storage'),
  pdf: query('pdf'),
  image: query('image-'),
  word: query('unscrambler'),
  days: query('days-until'),
  rng: query('random-number'),
  currency: query('currency'),
  converters: ids.filter(x => x.includes('converter'))
}, null, 2));
