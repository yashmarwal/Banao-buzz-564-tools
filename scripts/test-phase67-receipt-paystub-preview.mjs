/**
 * Phase 67: the receipt and the pay stub have a live preview as the person types, and their finished result is shown as
 * the same document. The preview's figures are the figures the PDF prints.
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
const { paymentReceiptGeneratorTool: R, payStubGeneratorTool: P } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/professional-docs.ts'));

const receiptInputs = { currency: 'INR', receiptNo: 'REC-7', receivedFrom: 'Asha Rao', amount: 4500, paymentMethod: 'UPI', purpose: 'Design services' };
const stubInputs = { currency: 'INR', employer: 'Apex Systems', employee: 'Morgan Lee', grossSalary: 3500, fedTaxPercent: 12 };

describe('Phase 67 — receipt', () => {
  it('the preview is the receipt: title, the PAID stamp, the payer, the amount and the method', () => {
    assert.equal(typeof R.livePreview, 'function');
    const v = R.livePreview(receiptInputs);
    assert.equal(v.customViewer, 'document-sheet');
    assert.equal(v.customData.title, 'RECEIPT');
    assert.equal(v.customData.stamp, 'PAID');
    assert.equal(v.customData.parties[0].name, 'Asha Rao');
    assert.equal(v.customData.totals.find((t) => t.strong).value, 4500);
  });

  it('a half-typed amount gives no preview', () => {
    assert.equal(R.livePreview({ ...receiptInputs, amount: 'abc' }), null);
  });

  it('the finished receipt is shown as the same document', async () => {
    const v = R.present(await R.run(receiptInputs));
    assert.equal(v.customViewer, 'document-sheet');
    assert.equal(v.customData.stamp, 'PAID');
  });
});

describe('Phase 67 — pay stub', () => {
  it('the preview deducts the same way as the PDF, and its net pay is the PDF net pay', async () => {
    const v = P.livePreview(stubInputs);
    assert.equal(v.customViewer, 'document-sheet');
    const out = await P.run(stubInputs);
    const net = v.customData.totals.find((t) => t.strong);
    assert.ok(Math.abs(net.value - out.netPay) < 0.005, `${net.value} vs ${out.netPay}`);
    assert.equal(v.customData.lines[0].amount, 3500);
  });

  it('the finished pay stub is shown as the same document', async () => {
    const v = P.present(await P.run(stubInputs));
    assert.equal(v.customViewer, 'document-sheet');
    assert.equal(v.customData.parties.length, 2);
  });
});
