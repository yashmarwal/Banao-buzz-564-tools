import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { CORE_TOOL_DEFINITIONS, getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));

console.log('CORE_TOOL_DEFINITIONS length:', CORE_TOOL_DEFINITIONS.length);

const testIds = [
  'mortgage-amortization-calculator',
  'pdf-merger',
  'image-compressor',
  'csv-to-json-converter',
  'sewing-fabric-yardage-quilt-block-calculator',
  'kubernetes-yaml-validator-deployment-service-builder',
  'dead-pixel-uniformity-screen-checker',
  'local-network-download-speed-estimator',
  'battery-status-charging-rate-monitor',
  'tabletop-rpg-character-sheet-vault',
  'live-chroma-key-previewer'
];

for (const id of testIds) {
  const engine = getToolDefinition(id);
  if (!engine) {
    console.error(`FAILED to resolve engine for '${id}'`);
    process.exit(1);
  } else {
    console.log(`Resolved: ${id} -> ${engine.title}`);
  }
}

console.log('All test engines resolved successfully!');
