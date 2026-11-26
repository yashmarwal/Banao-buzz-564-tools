/**
 * Phase 44: a downloaded file is exactly the file the tool made. Every place that saves a file is run with the shapes a
 * tool really hands over (raw bytes, a Blob, text, and a "data:" address, which is how the PDF tools return their file)
 * and the saved bytes are compared with the real thing. A "data:" address saved as plain text makes a corrupt PDF.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url, { interopDefault: true });
const { PDFDocument } = require(path.resolve(root, 'node_modules/.pnpm/node_modules/pdf-lib'));

// A tiny stand-in for the browser's download: remember the file that would be saved.
let saved;
beforeEach(() => { saved = null; });
const realCreate = URL.createObjectURL;
globalThis.URL.createObjectURL = (blob) => { saved = { blob }; return 'blob:test'; };
globalThis.URL.revokeObjectURL = () => {};
globalThis.document = {
  body: { appendChild() {}, removeChild() {} },
  createElement: () => ({ click() { saved = { ...(saved || {}), clicked: true }; }, set href(v) { saved = { ...(saved || {}), href: v }; }, set download(v) { saved = { ...(saved || {}), name: v }; } }),
};

const { saveFile } = jiti(path.resolve(root, 'apps/web/lib/tool/saveFile.ts'));
const { downloadResult } = jiti(path.resolve(root, 'apps/web/lib/studio/runner.ts'));

async function makePdf() {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]).drawText('hello');
  return doc.save();
}
const toDataUrl = (bytes, mime) => `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;
/** What would really be written to disk. */
async function writtenBytes() {
  assert.ok(saved?.clicked, 'a download was started');
  if (saved.blob) return Buffer.from(await saved.blob.arrayBuffer());
  const m = /^data:[^,]*;base64,(.*)$/s.exec(saved.href || '');
  assert.ok(m, 'the download points at either a file or a base64 data address');
  return Buffer.from(m[1], 'base64');
}

for (const [label, save] of [
  ['the tool page / Tray download (saveFile)', (f) => saveFile(f)],
  ['the Studio recipe download (downloadResult)', (f) => downloadResult(f)],
]) {
  describe(`Phase 44 — ${label}`, () => {
    it('a PDF handed over as a data address is saved as the real PDF, not as text', async () => {
      const pdf = Buffer.from(await makePdf());
      save({ filename: 'INV-1.pdf', mimeType: 'application/pdf', content: toDataUrl(pdf, 'application/pdf') });
      const out = await writtenBytes();
      assert.equal(out.subarray(0, 5).toString('latin1'), '%PDF-');
      assert.ok(out.equals(pdf), 'identical bytes');
      await PDFDocument.load(out); // and it opens
    });

    it('raw bytes and a Blob are saved unchanged', async () => {
      const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 255, 254]);
      save({ filename: 'a.png', mimeType: 'image/png', content: bytes });
      assert.ok((await writtenBytes()).equals(Buffer.from(bytes)));
      save({ filename: 'b.png', mimeType: 'image/png', content: new Blob([bytes], { type: 'image/png' }) });
      assert.ok((await writtenBytes()).equals(Buffer.from(bytes)));
    });

    it('text is saved as that text (UTF-8, ₹ intact), and a text data address is decoded too', async () => {
      save({ filename: 'a.txt', mimeType: 'text/plain;charset=utf-8', content: 'Total ₹1,500' });
      assert.equal((await writtenBytes()).toString('utf8'), 'Total ₹1,500');
      save({ filename: 'b.txt', mimeType: 'text/plain', content: 'data:text/plain;charset=utf-8,Hello%20%E2%82%B9' });
      assert.equal((await writtenBytes()).toString('utf8'), 'Hello ₹');
    });

    it('a large file (4 MB) comes through whole', async () => {
      const big = Buffer.alloc(4 * 1024 * 1024, 7); big.write('%PDF-1.7\n');
      save({ filename: 'big.pdf', mimeType: 'application/pdf', content: toDataUrl(big, 'application/pdf') });
      assert.ok((await writtenBytes()).equals(big));
    });
  });
}
