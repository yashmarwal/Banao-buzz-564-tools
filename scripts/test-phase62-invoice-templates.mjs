/**
 * Phase 62: the invoice has four looks (Modern, Classic, Minimal, Bold). The choice is a field on the form and shows in
 * the live preview at once. An unknown look falls back to Modern.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const { gstVatInvoiceGeneratorTool: T, INVOICE_TEMPLATES } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/professional-docs.ts'));

const base = {
  sellerName: 'Acme', buyerName: 'Apex', invoiceNumber: 'INV-1', taxPercent: 18, currency: 'INR',
  items: 'Web design, 2, 1500'
};

describe('Phase 62 — invoice templates', () => {
  it('there are four looks, and the form offers them', () => {
    assert.deepEqual(INVOICE_TEMPLATES.map((t) => t.value), ['modern', 'classic', 'minimal', 'bold']);
    const field = T.inputs.find((f) => f.id === 'template');
    assert.ok(field, 'the template is a field on the form');
    assert.equal(field.defaultValue, 'modern');
  });

  it('the chosen look reaches the preview', () => {
    for (const t of ['modern', 'classic', 'minimal', 'bold']) {
      assert.equal(T.livePreview({ ...base, template: t }).customData.template, t);
    }
  });

  it('an unknown or missing look falls back to Modern', () => {
    assert.equal(T.livePreview({ ...base, template: 'neon' }).customData.template, 'modern');
    assert.equal(T.livePreview(base).customData.template, 'modern');
  });
});
