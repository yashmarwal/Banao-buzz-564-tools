import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

const gameTools = ALL_TOOLS.filter(t => t.categoryId === 'gaming-tabletop-rpgs-interactive-sandboxes');
console.log('Gaming tools in registry:');
gameTools.forEach(t => console.log(`  '${t.id}' : ${t.title}`));
