import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const jiti = require('../node_modules/.pnpm/jiti@1.21.7/node_modules/jiti')(fileURLToPath(import.meta.url));

const { executeTool } = jiti('../packages/tool-engines/src/runner.ts');
const { ALL_TOOLS, getToolBySlug } = jiti('../packages/tool-registry/src/index.ts');
const { getSampleInputsForTool } = jiti('../packages/tool-engines/src/error-parser.ts');

const testSlugs = [
  'mortgage-amortization-calculator',
  'loan-payment-calculator',
  'investment-compound-growth-calculator',
  'salary-converter',
  'profit-margin-markup-calculator',
  'sales-tax-reverse-tax-calculator',
  'percentage-calculator',
  'bmi-calculator',
  'countdown-timer-with-alarm-presets'
];

async function run() {
  console.log('Testing workstation tool selection & execution...');
  for (const slug of testSlugs) {
    const tool = getToolBySlug(slug) || ALL_TOOLS.find(t => t.slug === slug);
    if (!tool) {
      console.error(`FAIL: Tool not found for slug ${slug}`);
      process.exit(1);
    }
    const sample = getSampleInputsForTool(tool);
    const res = await executeTool(tool, sample);
    if (!res.success) {
      console.error(`FAIL: ${slug} -> ${res.error}`);
      process.exit(1);
    }
    console.log(`✓ PASS: ${tool.title} (${slug}) ->`, typeof res.data === 'object' ? Object.keys(res.data).slice(0, 3).join(', ') : res.data);
  }
  console.log('\nAll workstation tools verified cleanly!');
}

run();
