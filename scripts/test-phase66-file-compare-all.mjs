/**
 * Phase 66: every file tool that changes a file shows before and after. Image tools compare the two pictures; PDF tools
 * compare the sizes. A tool that already has its own comparison keeps it, and a change that makes the file bigger says so.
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
const { addFileComparison, COMPARED_FILE_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/file-compare.ts'));

const pngFile = { name: 'a.png', type: 'image/png', size: 60000, dataUrl: 'data:image/png;base64,AAAA' };
const pdfFile = { name: 'a.pdf', type: 'application/pdf', size: 60000, bytes: new Uint8Array(60000) };

describe('Phase 66 — which tools are compared', () => {
  it('the image converters and the PDF tools that change a file are in the list', () => {
    for (const slug of ['jpg-png-converter', 'avif-to-jpg-png-converter', 'heic-to-jpg-png-converter', 'image-cropper', 'pdf-merger', 'pdf-compressor', 'pdf-splitter']) {
      assert.ok(COMPARED_FILE_TOOLS.has(slug), slug);
    }
  });
});

describe('Phase 66 — an image result compares the pictures', () => {
  it('the original and the converted picture, with their sizes', () => {
    const view = { headline: 'Converted image to WEBP', preview: { type: 'image', dataUrl: 'data:image/webp;base64,BBBB' }, download: { filename: 'a.webp', mimeType: 'image/webp', content: 'data:image/webp;base64,BBBB' } };
    const out = addFileComparison(view, 'jpg-png-converter', [pngFile]);
    assert.equal(out.customViewer, 'compare');
    assert.equal(out.customData.before.dataUrl, 'data:image/png;base64,AAAA');
    assert.equal(out.customData.after.dataUrl, 'data:image/webp;base64,BBBB');
    assert.equal(out.customData.before.bytes, 60000);
  });

  it('a converted picture that is bigger says so, and shows no saving bar', () => {
    const view = { preview: { type: 'image', dataUrl: 'data:image/webp;base64,' + 'A'.repeat(200000) } };
    const out = addFileComparison(view, 'jpg-png-converter', [pngFile]);
    assert.equal(out.customData.savedPercent, null);
    assert.match(out.customData.summaryText, /bigger/i);
  });
});

describe('Phase 66 — a PDF result compares the sizes', () => {
  it('the input size and the new file size, with no picture', () => {
    const view = { headline: 'Optimized PDF', download: { filename: 'a.pdf', mimeType: 'application/pdf', content: 'data:application/pdf;base64,' + 'A'.repeat(40000) } };
    const out = addFileComparison(view, 'pdf-compressor', [pdfFile]);
    assert.equal(out.customViewer, 'compare');
    assert.equal(out.customData.before.dataUrl, null);
    assert.equal(out.customData.before.bytes, 60000);
    assert.equal(out.customData.savedPercent, 50);
  });
});

describe('Phase 66 — an unchanged size is not called bigger', () => {
  it('the same size says so, in words', () => {
    const view = { preview: { type: 'image', dataUrl: 'data:image/png;base64,' + 'A'.repeat(80000) } };
    const out = addFileComparison(view, 'jpg-png-converter', [pngFile]);
    assert.equal(out.customData.savedPercent, null);
    assert.match(out.customData.summaryText, /No change in size/);
  });
});

describe('Phase 66 — nothing else changes', () => {
  it('a tool that already has a viewer keeps it, and a tool that is not a file change is left alone', () => {
    const own = { customViewer: 'gradient', customData: {} };
    assert.equal(addFileComparison(own, 'pdf-compressor', [pdfFile]), own);
    const other = { headline: 'x' };
    assert.equal(addFileComparison(other, 'word-character-counter', [pdfFile]), other);
    assert.equal(addFileComparison(other, 'pdf-compressor', []), other);
  });
});
