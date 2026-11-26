# How to Add a Tool to Banao Buzz in 15 Minutes (`docs/HOW-TO-ADD-A-TOOL.md`)

This guide outlines the standard 15-minute procedure for adding a new tool or promoting an existing `hidden` tool to `ready` status in the Banao Buzz monorepo.

---

## The Prime Directive

Before writing code, verify that your implementation satisfies our core architectural rules:
1. **100% In-Browser Execution**: All computations and file manipulations run inside the user's browser (Web APIs, WebCrypto, Canvas, or pure TypeScript). No private inputs or files are ever sent to external cloud servers.
2. **Real Input $\rightarrow$ Real Output**: Answers must be computed directly from user inputs. Never use mock data, hardcoded constants, or generic fallbacks (`value * 1.18`).
3. **Normal-User UX**: Return clear headlines, formatted metric details, or clean downloads. The user never types or reads raw JSON.
4. **Zero Node-Only APIs in Browser**: Never use `require('crypto')`, `Buffer`, or `fs` in browser-facing code. Use standard WebCrypto, `TextEncoder`/`TextDecoder`, and typed arrays.

---

## Step 1: Define the Tool Engine

Create or add your tool definition in `packages/tool-engines/src/engines/definitions/` using the canonical `defineTool` helper:

```ts
// packages/tool-engines/src/engines/definitions/calculators.ts
import { defineTool, ToolUserError } from '../../core/define-tool';

export const fuelCostCalculatorTool = defineTool({
  id: 'fuel-cost-calculator',
  slug: 'fuel-cost-calculator',
  title: 'Trip Fuel Cost Calculator',
  summary: 'Calculate total gas expense, liters needed, and cost per kilometer.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'distance',
      label: 'Trip Distance (km)',
      type: 'number',
      defaultValue: 300,
      min: 1,
      required: true,
      inputMode: 'numeric',
      help: 'Total one-way or round-trip driving distance'
    },
    {
      id: 'efficiency',
      label: 'Fuel Efficiency (L / 100km)',
      type: 'number',
      defaultValue: 7.5,
      min: 0.1,
      step: 0.1,
      required: true,
      inputMode: 'decimal',
      help: 'Vehicle consumption rating'
    },
    {
      id: 'pricePerLiter',
      label: 'Gas Price per Liter ($)',
      type: 'number',
      defaultValue: 1.65,
      min: 0,
      step: 0.01,
      required: true,
      inputMode: 'decimal',
      help: 'Current fuel price per liter'
    }
  ],
  examples: [
    {
      label: 'Standard Commute (300 km)',
      values: { distance: 300, efficiency: 7.5, pricePerLiter: 1.65 }
    }
  ],
  async run(inputs) {
    const dist = Number(inputs.distance);
    const eff = Number(inputs.efficiency);
    const price = Number(inputs.pricePerLiter);

    if (dist <= 0) {
      throw new ToolUserError('Invalid Distance', 'Distance must be greater than zero.', 'Enter a positive distance in kilometers.', 'distance');
    }

    const litersNeeded = (dist / 100) * eff;
    const totalCost = litersNeeded * price;
    const costPerKm = totalCost / dist;

    return {
      dist,
      litersNeeded,
      totalCost,
      costPerKm
    };
  },
  present(output) {
    return {
      headline: `Estimated Fuel Cost: $${output.totalCost.toFixed(2)}`,
      subheadline: `${output.litersNeeded.toFixed(1)} Liters needed for ${output.dist} km trip`,
      badge: `$${output.costPerKm.toFixed(2)} / km`,
      details: [
        { label: 'Total Trip Cost', value: `$${output.totalCost.toFixed(2)}` },
        { label: 'Total Fuel Volume', value: `${output.litersNeeded.toFixed(2)} L` },
        { label: 'Cost Per Kilometer', value: `$${output.costPerKm.toFixed(3)} / km` }
      ],
      copyText: `Fuel Cost: $${output.totalCost.toFixed(2)} | Fuel: ${output.litersNeeded.toFixed(2)}L`
    };
  }
});
```

Export your new tool in `packages/tool-engines/src/engines/definitions/index.ts`.

---

## Step 2: Register Tool Metadata in the Registry

Add or update the tool entry in `packages/tool-registry/src/tools-data.ts`:

```ts
{
  id: 'fuel-cost-calculator',
  slug: 'fuel-cost-calculator',
  title: 'Trip Fuel Cost Calculator',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  description: 'Calculate total gas expense, liters needed, and cost per kilometer.',
  isOnline: false,
  tier: 'A',
  tags: ['fuel', 'gas', 'trip', 'mileage', 'calculator'],
  defaultSampleInput: JSON.stringify({ distance: 300, efficiency: 7.5, pricePerLiter: 1.65 }),
  inputs: [ /* Match your FieldSpec definitions */ ]
}
```

---

## Step 3: Add Known-Answer Test (KAT)

In `scripts/test-phase8-known-answers.mjs`, add your exact known-answer test vector:

```ts
it('XX. Fuel Cost: 300 km at 7.5 L/100km and $1.65/L -> $37.13 total cost', async () => {
  const res = await runToolEngine('fuel-cost-calculator', {
    distance: 300,
    efficiency: 7.5,
    pricePerLiter: 1.65
  });
  assert.ok(res.success);
  assert.ok(res.resultView.headline.includes('$37.13'));
});
```

Because your tool is now in `READY_TOOLS`, the Universal 4-Fold test suite will automatically run:
1. Normal sample inputs with valid non-empty headline.
2. Edge cases and zero handling without throwing unhandled exceptions.
3. Clean `ToolUserError` when required inputs are missing.
4. Mutation verification (altering inputs alters the output).

---

## Step 4: Verify CI Gates & Build

Run the automated verification suite:

```bash
# 1. Run all tests including CI gates and known-answers
pnpm test

# 2. Run TypeScript typecheck
pnpm typecheck

# 3. Refresh the list of live tools (docs/tools.csv)
node scripts/export-tools-csv.mjs

# 4. Verify Next.js production build
pnpm build
```

Once all checks exit with code `0`, your tool is officially ready and will automatically appear in search, category views, and sitemap.
