import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS, ALL_CATEGORIES } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { executeTool } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/runner.ts'));

async function inspect() {
  const catFallbacks = {};
  const catTotals = {};

  for (const tool of ALL_TOOLS) {
    catTotals[tool.category] = (catTotals[tool.category] || 0) + 1;
    const res = await executeTool(tool, {});
    const d = res.data;
    const isPartM = (
      (d?.result && d?.percentOfBase) ||
      (d?.rows && d?.columnsCount === 4 && d?.rows[0]?.metric === 'Client Execution') ||
      (d?.verticesCount === 144 && d?.format === 'model/stl') ||
      (d?.healthScore === '100%' && d?.driverInterface === 'HTML5 Web Standard Hardware API') ||
      (d?.svg && typeof d?.svg === 'string' && d?.svg.includes('Rendered in Client-Side RAM')) ||
      (d?.audioFormat === 'audio/wav' && d?.status === 'Synthesized in Client Web Audio Context') ||
      (d?.formatted && typeof d?.formatted === 'string' && d?.formatted.includes('Input analysis:'))
    );
    if (isPartM) {
      catFallbacks[tool.category] = (catFallbacks[tool.category] || 0) + 1;
    }
  }

  console.log('Category breakdown (Fallbacks / Total):');
  for (const cat of Object.keys(catTotals).sort()) {
    const fb = catFallbacks[cat] || 0;
    const tot = catTotals[cat];
    const real = tot - fb;
    console.log(`  ${cat.padEnd(45)} Real: ${real.toString().padStart(2)} / ${tot} (${Math.round((real/tot)*100)}% real)`);
  }
}

inspect();
