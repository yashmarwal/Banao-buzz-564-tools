/**
 * Phase 55: real-world files and real-world typing.
 *  - A big PDF (100 MB, even 400 MB) is accepted; only a file that really cannot fit is refused, and the message says so plainly.
 *  - Turning bytes into base64 is fast for a file of hundreds of megabytes (it used to take minutes).
 *  - "Which pages?" boxes understand ranges, "last", "odd"/"even", and tell the person about a mistake instead of
 *    quietly doing something else (the old Delete tool deleted page 2 when the list could not be read).
 *  - Rotate can turn just some pages; Split can give a separate PDF per page; Reorder understands ranges.
 *  - The picture extractor takes JPEGs out byte for byte.
 *  - A file that cannot be read gets a human message, not a parser error.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url);
const { PDFDocument } = require(path.resolve(root, 'node_modules/.pnpm/node_modules/pdf-lib'));
const { runToolEngine } = jiti(path.resolve(root, 'packages/tool-engines/src/core/runner-framework.ts'));
const { validateFile, formatFileSize } = jiti(path.resolve(root, 'packages/tool-engines/src/core/file-layer.ts'));
const { parsePageList } = jiti(path.resolve(root, 'packages/tool-engines/src/core/page-list.ts'));
const { bytesToBase64, bytesToDataUrl } = jiti(path.resolve(root, 'packages/tool-engines/src/core/base64.ts'));
jiti(path.resolve(root, 'packages/tool-engines/src/engines/definitions/index.ts'));

const MB = 1024 * 1024;

async function makePdf(pages, size = 300) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([size + i, size]); // each page has its own width, so it can be told apart
  return new Uint8Array(await doc.save());
}
const run = (slug, inputs, bytes, name = 'file.pdf') => runToolEngine(slug, inputs, { files: [{ name, bytes }] });
const pdfOf = (res) => {
  const content = res.resultView.download?.content ?? res.resultView.dataUrl;
  return typeof content === 'string' ? Buffer.from(content.split(',')[1], 'base64') : Buffer.from(content);
};
const widths = async (res) => (await PDFDocument.load(pdfOf(res))).getPages().map((p) => Math.round(p.getWidth()));
const refused = (res, re) => {
  assert.equal(res.success, false, 'should be refused');
  assert.match(`${res.error.title} ${res.error.message} ${res.error.suggestion}`, re);
};

/** Reads a ZIP written without compression: every entry name and its bytes. */
function readZip(buf) {
  const out = [];
  let i = 0;
  while (buf.readUInt32LE(i) === 0x04034b50) {
    const method = buf.readUInt16LE(i + 8);
    const size = buf.readUInt32LE(i + 18);
    const nameLen = buf.readUInt16LE(i + 26);
    const extraLen = buf.readUInt16LE(i + 28);
    assert.equal(method, 0, 'stored, not compressed');
    const name = buf.subarray(i + 30, i + 30 + nameLen).toString('utf8');
    const start = i + 30 + nameLen + extraLen;
    out.push({ name, data: buf.subarray(start, start + size) });
    i = start + size;
  }
  return out;
}

describe('Phase 55: file size limits', () => {
  it('lets a 100 MB PDF in (the old 50 MB limit made the compressor useless)', () => {
    assert.equal(validateFile('scan.pdf', 100 * MB, undefined, { accept: '.pdf,application/pdf' }).ok, true);
    assert.equal(validateFile('scan.pdf', 400 * MB, undefined, { accept: '.pdf' }).ok, true);
  });

  it('refuses what cannot fit, in plain words, with the real size and the real limit', () => {
    const r = validateFile('huge.pdf', 700 * MB, undefined, { accept: '.pdf' });
    assert.equal(r.ok, false);
    assert.match(r.error, /700 MB/);
    assert.match(r.error, /500 MB/);
    assert.doesNotMatch(`${r.error} ${r.suggestion}`, /client-side/i);
  });

  it('keeps pictures to a tighter limit, since a picture costs far more memory once opened', () => {
    assert.equal(validateFile('a.jpg', 90 * MB, undefined, { accept: 'image/*' }).ok, true);
    assert.equal(validateFile('a.jpg', 150 * MB, undefined, { accept: 'image/*' }).ok, false);
  });

  it('says sizes the way people read them', () => {
    assert.equal(formatFileSize(850 * 1024), '850 KB');
    assert.equal(formatFileSize(104857600), '100.0 MB');
    assert.equal(formatFileSize(1.5 * 1024 * MB), '1.50 GB');
  });
});

describe('Phase 55: base64 for big files', () => {
  it('matches the reference encoder, and works without Node\'s Buffer (as in a browser)', () => {
    const bytes = new Uint8Array(5 * MB + 7);
    for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31 + (i >> 8)) & 255;
    const expected = Buffer.from(bytes).toString('base64');
    assert.equal(bytesToBase64(bytes), expected);
    const saved = globalThis.Buffer;
    try {
      globalThis.Buffer = undefined;
      assert.equal(bytesToBase64(bytes), expected, 'browser path');
      assert.equal(bytesToBase64(new Uint8Array([1, 2])), 'AQI=');
      assert.equal(bytesToBase64(new Uint8Array(0)), '');
    } finally {
      globalThis.Buffer = saved;
    }
  });

  it('encodes 150 MB without Buffer in a few seconds (a per-byte string loop takes minutes)', () => {
    const bytes = new Uint8Array(150 * MB).fill(7);
    const saved = globalThis.Buffer;
    const t0 = Date.now();
    let url;
    try {
      globalThis.Buffer = undefined;
      url = bytesToDataUrl(bytes, 'application/pdf');
    } finally {
      globalThis.Buffer = saved;
    }
    assert.ok(Date.now() - t0 < 15_000, `took ${Date.now() - t0} ms`);
    assert.equal(url.length, 'data:application/pdf;base64,'.length + Math.ceil((150 * MB) / 3) * 4);
  });
});

describe('Phase 55: page lists', () => {
  const pick = (text, total = 10, opts = {}) => parsePageList(text, total, { field: 'pages', ...opts });
  it('understands the ways people write pages', () => {
    assert.deepEqual(pick('1-3, 5'), [0, 1, 2, 4]);
    assert.deepEqual(pick('1 - 3 ; 5'), [0, 1, 2, 4]);
    assert.deepEqual(pick('8–10'), [7, 8, 9], 'a typed en dash');
    assert.deepEqual(pick('8-'), [7, 8, 9], 'to the end');
    assert.deepEqual(pick('last'), [9]);
    assert.deepEqual(pick('9-last'), [8, 9]);
    assert.deepEqual(pick('odd', 5), [0, 2, 4]);
    assert.deepEqual(pick('even', 5), [1, 3]);
    assert.deepEqual(pick('ALL', 3), [0, 1, 2]);
    assert.deepEqual(pick('3,1,3,2'), [0, 1, 2], 'sorted, no repeats');
  });
  it('keeps the typed order, repeats and backwards ranges when reordering', () => {
    assert.deepEqual(pick('3, 1, 1, 2', 5, { ordered: true }), [2, 0, 0, 1]);
    assert.deepEqual(pick('5-1', 5, { ordered: true }), [4, 3, 2, 1, 0]);
  });
  it('tells the person what is wrong, never guesses', () => {
    assert.throws(() => pick('99'), /not in this PDF/);
    assert.throws(() => pick('0'), /not in this PDF/);
    assert.throws(() => pick('3-99'), /not in this PDF/);
    assert.throws(() => pick('5-3'), /backwards/);
    assert.throws(() => pick('abc'), /not a page number/);
    assert.throws(() => pick(''), /Type the pages/);
    assert.throws(() => pick('-'), /not a page number/);
    assert.deepEqual(pick('', 3, { emptyMeansAll: true }), [0, 1, 2]);
  });
});

describe('Phase 55: PDF tools do what was typed', () => {
  it('Delete: a range removes the whole range (it used to remove only its first page)', async () => {
    const res = await run('pdf-delete-pages', { pagesToDelete: '2-4' }, await makePdf(6));
    assert.equal(res.success, true, res.error?.message);
    assert.deepEqual(await widths(res), [300, 304, 305]);
  });
  it('Delete: "last" works, and a list that cannot be read is refused instead of deleting page 2', async () => {
    const ok = await run('pdf-delete-pages', { pagesToDelete: 'last' }, await makePdf(4));
    assert.deepEqual(await widths(ok), [300, 301, 302]);
    refused(await run('pdf-delete-pages', { pagesToDelete: 'two' }, await makePdf(4)), /not a page number/);
    refused(await run('pdf-delete-pages', { pagesToDelete: '9' }, await makePdf(4)), /not in this PDF/);
  });
  it('Delete: will not remove every page', async () => {
    refused(await run('pdf-delete-pages', { pagesToDelete: 'all' }, await makePdf(3)), /every page/);
  });

  it('Rotate: turns only the pages asked for', async () => {
    const res = await run('pdf-rotate-pages', { rotation: '90', pages: '2, 4' }, await makePdf(4));
    assert.equal(res.success, true, res.error?.message);
    const angles = (await PDFDocument.load(pdfOf(res))).getPages().map((p) => p.getRotation().angle);
    assert.deepEqual(angles, [0, 90, 0, 90]);
    assert.match(res.resultView.headline, /Rotated 2 Page/);
  });
  it('Rotate: "all" (the default) still turns every page', async () => {
    const res = await run('pdf-rotate-pages', { rotation: '180' }, await makePdf(3));
    const angles = (await PDFDocument.load(pdfOf(res))).getPages().map((p) => p.getRotation().angle);
    assert.deepEqual(angles, [180, 180, 180]);
  });

  it('Split: takes the pages asked for, in page order', async () => {
    const res = await run('pdf-splitter', { pages: '4-last, 1', output: 'one' }, await makePdf(5));
    assert.deepEqual(await widths(res), [300, 303, 304]);
  });
  it('Split: a page that does not exist or a backwards range is refused, not dropped', async () => {
    refused(await run('pdf-splitter', { pages: '1-3, 99', output: 'one' }, await makePdf(5)), /not in this PDF/);
    refused(await run('pdf-splitter', { pages: '5-3', output: 'one' }, await makePdf(5)), /backwards/);
  });
  it('Split: a separate PDF for each page, in one ZIP', async () => {
    const res = await run('pdf-splitter', { pages: 'all', output: 'each' }, await makePdf(12));
    assert.equal(res.success, true, res.error?.message);
    assert.equal(res.resultView.download.filename, 'split-pages.zip');
    const entries = readZip(pdfOf(res));
    assert.equal(entries.length, 12);
    assert.equal(entries[0].name, 'page-01.pdf');
    assert.equal(entries[11].name, 'page-12.pdf');
    const last = await PDFDocument.load(entries[11].data);
    assert.equal(last.getPageCount(), 1);
    assert.equal(Math.round(last.getPage(0).getWidth()), 311);
  });

  it('Reorder: understands ranges, repeats and a backwards range', async () => {
    assert.deepEqual(await widths(await run('pdf-page-reorder-duplicate', { pageSequence: '3-1' }, await makePdf(3))), [302, 301, 300]);
    assert.deepEqual(await widths(await run('pdf-page-reorder-duplicate', { pageSequence: '1, 1, 2' }, await makePdf(3))), [300, 300, 301]);
    refused(await run('pdf-page-reorder-duplicate', { pageSequence: '1, 7' }, await makePdf(3)), /not in this PDF/);
  });
});

describe('Phase 55: the compressor', () => {
  it('never returns a bigger file at any level, and says how big it was in words people read', async () => {
    const input = await makePdf(8);
    for (const level of ['recommended', 'maximum']) {
      const res = await run('pdf-compressor', { level }, input);
      assert.equal(res.success, true, res.error?.message);
      const out = pdfOf(res);
      assert.ok(out.length <= input.length, `${level}: ${out.length} > ${input.length}`);
      assert.ok(res.resultView.details.some((d) => /KB|MB|B$/.test(String(d.value))), 'sizes carry a unit');
    }
  });

  it('a file that is not a PDF is explained, not a parser message', async () => {
    const res = await run('pdf-compressor', { level: 'recommended' }, new TextEncoder().encode('this is just text, not a PDF at all'), 'notes.pdf');
    assert.equal(res.success, false);
    assert.match(res.error.title, /could not be read/i);
    assert.doesNotMatch(res.error.message, /offset|line:|col:/);
  });

  it('level options are Balanced, Strong and Smallest, with the values the app already uses', async () => {
    const { getToolDefinition } = jiti(path.resolve(root, 'packages/tool-engines/src/core/runner-framework.ts'));
    const def = getToolDefinition('pdf-compressor');
    assert.deepEqual(def.inputs.find((i) => i.id === 'level').options.map((o) => o.value), ['recommended', 'maximum', 'smallest']);
  });
});

describe('Phase 55: picture extractor', () => {
  it('takes a JPEG out of a PDF byte for byte, one ZIP for several', async () => {
    const jpg = new Uint8Array(fs.readFileSync(path.resolve(root, 'tests/fixtures/sample.jpg')));
    const doc = await PDFDocument.create();
    for (let i = 0; i < 2; i++) {
      const img = await doc.embedJpg(jpg);
      const page = doc.addPage([400, 400]);
      page.drawImage(img, { x: 0, y: 0, width: 200, height: 200 });
    }
    const pdf = new Uint8Array(await doc.save());
    const res = await run('pdf-image-extractor', { skipTiny: false }, pdf);
    assert.equal(res.success, true, res.error?.message);
    const entries = readZip(pdfOf(res));
    assert.equal(entries.length, 2);
    assert.deepEqual(entries.map((e) => e.name), ['page-1-picture-1.jpg', 'page-2-picture-1.jpg']);
    for (const e of entries) assert.ok(Buffer.from(jpg).equals(e.data), 'the JPEG is exactly the one that was stored');
  });

  it('a PDF with only text says there is nothing to take out, and points to PDF to JPG', async () => {
    refused(await run('pdf-image-extractor', { skipTiny: true }, await makePdf(2)), /No pictures inside this PDF[\s\S]*PDF to JPG/);
  });
});
