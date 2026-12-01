/**
 * Phase 61: the invoice has a live preview. It is computed as the person types (no PDF, so it is instant), it shows the
 * same totals the PDF will print, and a half-typed form gives no preview rather than an error.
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
const { gstVatInvoiceGeneratorTool: T } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/professional-docs.ts'));

const inputs = {
  sellerName: 'Acme Solutions Pvt Ltd', buyerName: 'Apex Global Enterprises', invoiceNumber: 'INV-2026-0042',
  taxPercent: 18, currency: 'INR',
  items: 'Cloud Architecture Consulting, 1, 1200\nUI/UX Performance Audit, 1, 800\nSoftware Licensing, 5, 150'
};

describe('Phase 61 — the invoice previews as it is typed', () => {
  it('the preview is ready at once, without making a PDF, and shows the invoice', () => {
    assert.equal(typeof T.livePreview, 'function');
    const v = T.livePreview(inputs);
    assert.equal(v.customViewer, 'invoice-sheet');
    assert.equal(v.customData.items.length, 3);
    assert.equal(v.customData.grandTotal, 3245);
    assert.equal(v.customData.displaySymbol ?? v.customData.symbol, '₹');
  });

  it('the preview and the PDF agree on every total', async () => {
    const pdf = await T.run(inputs);
    const v = T.livePreview(inputs).customData;
    assert.equal(v.subtotal, pdf.subtotal);
    assert.equal(v.taxAmount, pdf.taxAmount);
    assert.equal(v.grandTotal, pdf.grandTotal);
  });

  it('a half-typed form gives no preview, and does not throw', () => {
    assert.equal(T.livePreview({ ...inputs, items: '' }), null);
    assert.equal(T.livePreview({ ...inputs, items: 'Web design' }), null); // a line with no price yet
  });
});
