/**
 * Phase 44: the PDF document tools (invoice, receipt, pay stub) never hand back a wrong or broken PDF. Typical ways of
 * typing a line ("Web design, 2, ₹1,500", a description with commas) work; input that cannot make a correct document
 * gets a clear message that names the line, instead of "NaN" amounts or a crash; and every PDF that is made reopens.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url);
const { PDFDocument, PDFRawStream, decodePDFRawStream } = require(path.resolve(root, 'node_modules/.pnpm/node_modules/pdf-lib'));
const { runToolEngine } = jiti(path.resolve(root, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(root, 'packages/tool-engines/src/engines/definitions/index.ts'));

const INVOICE = 'gst-vat-invoice-generator';
const RECEIPT = 'payment-receipt-generator-with-paid-stamp';
const base = { sellerName: 'Banao Corp India', buyerName: 'Global Tech LLC', invoiceNumber: 'INV-1', taxPercent: 18, currency: 'INR' };
const invoice = (over) => runToolEngine(INVOICE, { ...base, ...over });

async function assertGoodPdf(res) {
  assert.equal(res.success, true, res.error?.message);
  const url = res.resultView.download.content;
  assert.match(url, /^data:application\/pdf;base64,/);
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  assert.equal(bytes.subarray(0, 5).toString('latin1'), '%PDF-');
  const doc = await PDFDocument.load(bytes);
  assert.ok(doc.getPageCount() >= 1);
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    const s = obj instanceof PDFRawStream ? Buffer.from(decodePDFRawStream(obj).decode()).toString('latin1') : String(obj);
    assert.ok(!/\bNaN\b|\bInfinity\b/.test(s), 'no NaN or Infinity inside the PDF');
  }
}
const refused = (res, ...words) => {
  assert.equal(res.success, false, 'should be refused with a message');
  const text = `${res.error.title} ${res.error.message} ${res.error.suggestion}`;
  for (const w of words) assert.match(text, w, text);
};

describe('Phase 44 — invoice: lines people really type', () => {
  it('a price with a rupee sign and a thousands comma', async () => {
    const res = await invoice({ items: 'Web design, 2, ₹1,500\nHosting, 1, 800' });
    await assertGoodPdf(res);
    assert.match(res.resultView.headline, /4,484\.00/); // (3000 + 800) + 18%
  });
  it('a description that has commas in it', async () => {
    const res = await invoice({ items: 'Design, branding and print, 3, 4500' });
    await assertGoodPdf(res);
    assert.match(res.resultView.headline, /15,930\.00/); // 13500 + 18%
  });
  it('item and price only (one of each), blank lines, and decimals', async () => {
    const res = await invoice({ items: '\nConsulting, 750\n\nPaper, 3, 12.5\n' });
    await assertGoodPdf(res);
    assert.match(res.resultView.headline, /929\.25/); // 787.50 + 18%
    assert.equal(res.resultView.details.find((d) => d.label === 'Subtotal').value.replace(/[^\d.]/g, ''), '787.50');
  });
});

describe('Phase 44 — invoice: input that cannot make a correct invoice is refused, clearly', () => {
  it('words where a number should be, and a line with no price', async () => {
    refused(await invoice({ items: 'Logo design, two, five hundred' }), /line 1/i, /price/i);
    refused(await invoice({ items: 'Good line, 1, 100\nConsulting' }), /line 2/i, /price/i);
  });
  it('a quantity below 1, a negative price, an absurdly large number', async () => {
    refused(await invoice({ items: 'Thing, 0, 100' }), /line 1/i, /quantity/i);
    refused(await invoice({ items: 'Refund, 1, -100' }), /line 1/i, /negative|price/i);
    refused(await invoice({ items: 'Gold, 99999999999999999999, 99999999999999999999' }), /line 1/i, /too large|large/i);
  });
  it('more lines than fit on the page', async () => {
    refused(await invoice({ items: Array.from({ length: 40 }, (_, i) => `Item ${i + 1}, 1, 10`).join('\n') }), /25/);
  });
  it('a tax rate that is not a number', async () => {
    refused(await invoice({ items: 'A, 1, 100', taxPercent: 'abc' }), /tax|rate/i);
  });
});

describe('Phase 44 — names and text on the page', () => {
  it('curly quotes, dashes, accents and the rupee sign print fine', async () => {
    await assertGoodPdf(await invoice({ sellerName: 'Café “Zoë” — Rs ₹', buyerName: 'O’Brien & Sons', items: 'Chai – large, 2, 50' }));
  });
  it('letters this PDF cannot print are refused with a plain sentence (not a crash, not a broken file)', async () => {
    refused(await invoice({ sellerName: 'शर्मा ट्रेडर्स', items: 'A, 1, 10' }), /English letters/i, /seller/i);
    refused(await invoice({ buyerName: 'Zoë 🙂', items: 'A, 1, 10' }), /English letters/i, /buyer/i);
  });
  it('very long names and descriptions are cut to fit the page and the PDF is still good', async () => {
    await assertGoodPdf(await invoice({ sellerName: 'X'.repeat(400), buyerName: 'Y'.repeat(400), items: `${'Long description '.repeat(30)}, 1, 10` }));
  });
});

describe('Phase 44 — receipt and pay stub', () => {
  it('a normal receipt is good, and a non-printable name or a non-number amount is refused clearly', async () => {
    const ok = { receiptNo: 'R-1', receivedFrom: 'Sarah Connor', amount: 450, paymentMethod: 'Cash', purpose: 'Consultation', currency: 'INR' };
    await assertGoodPdf(await runToolEngine(RECEIPT, ok));
    refused(await runToolEngine(RECEIPT, { ...ok, receivedFrom: 'राम' }), /English letters/i);
    refused(await runToolEngine(RECEIPT, { ...ok, amount: 'abc' }), /amount|number/i);
  });
  it('a normal pay stub is good, and a non-printable name is refused clearly', async () => {
    const ok = { employer: 'Acme Inc', employee: 'Jane Doe', grossSalary: 3500, fedTaxPercent: 12, currency: 'USD' };
    await assertGoodPdf(await runToolEngine('pay-stub-generator', ok));
    refused(await runToolEngine('pay-stub-generator', { ...ok, employee: 'राम' }), /English letters/i);
  });
});
