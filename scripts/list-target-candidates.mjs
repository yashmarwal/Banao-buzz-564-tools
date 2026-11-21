import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const defsDir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const defFiles = fs.readdirSync(defsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const implementedIds = new Set();
for (const f of defFiles) {
  const content = fs.readFileSync(path.join(defsDir, f), 'utf8');
  for (const m of content.matchAll(/defineTool\([\s\S]*?id:\s*['"]([^'"]+)['"]/g)) {
    implementedIds.add(m[1]);
  }
  for (const m of content.matchAll(/slug:\s*['"]([^'"]+)['"]/g)) {
    implementedIds.add(m[1]);
  }
}

const targetCats = [
  'gaming-tabletop-rpgs-interactive-sandboxes',
  'camera-qr-ar-p2p-interactive-micro-apps',
  'music-audio-production-creative-studios',
  'hardware-device-browser-diagnostics',
  'gis-maps-astronomy-geospatial-tools',
  '3d-cad-spatial-browser-tools',
  'reading-writing-ebooks-subtitles-fonts',
  'electronics-iot-embedded-robotics',
  'devops-cloud-architecture-kubernetes-git-workflows',
  'home-diy-woodwork-sewing-everyday-life'
];

for (const cat of targetCats) {
  const unimp = ALL_TOOLS.filter(t => t.categoryId === cat && !implementedIds.has(t.id) && !implementedIds.has(t.slug));
  console.log(`\n=== Category: ${cat} (${unimp.length} unimplemented) ===`);
  for (const t of unimp) {
    console.log(`  id: '${t.id}', slug: '${t.slug}', title: "${t.title}"`);
  }
}
