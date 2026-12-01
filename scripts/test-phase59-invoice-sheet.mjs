/**
 * Phase 59: the invoice result is shown as the invoice itself (a sheet with parties, lines and totals), with the PDF
 * download, not as a headline and a text list.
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

describe('Phase 59 — the invoice is shown as the invoice', () => {
  it('the run keeps the currency symbol the PDF uses', async () => {
    const out = await T.run(inputs);
    assert.equal(out.displaySymbol, '₹');
    assert.equal(out.symbol, 'INR ', 'the PDF uses the ISO code, since its font cannot print the rupee sign');
  });

  it('the result is an invoice sheet with the parties, every line, the tax and the total', async () => {
    const out = await T.run(inputs);
    const v = T.present(out);
    assert.equal(v.customViewer, 'invoice-sheet');
    const d = v.customData;
    assert.equal(d.invoiceNumber, 'INV-2026-0042');
    assert.equal(d.seller.name, 'Acme Solutions Pvt Ltd');
    assert.equal(d.buyer.name, 'Apex Global Enterprises');
    assert.equal(d.items.length, 3);
    assert.equal(d.items[0].description, 'Cloud Architecture Consulting');
    assert.equal(d.subtotal, 2750);
    assert.equal(d.taxAmount, 495);
    assert.equal(d.grandTotal, 3245);
    assert.equal(d.symbol, '₹');
  });

  it('the PDF download is still offered', async () => {
    const out = await T.run(inputs);
    const v = T.present(out);
    assert.equal(v.download.filename, 'INV-2026-0042.pdf');
    assert.ok(v.download.content || v.preview);
  });
});
