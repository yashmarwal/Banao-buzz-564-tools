/**
 * Phase 63: the file tools show their result as a comparison: the original and the compressed picture side by side with
 * their sizes. The image compressor also offers three quality presets: Best quality, Recommended, Smallest file.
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
const { imageCompressorTool: T } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/media-image.ts'));

const output = {
  noFile: false, originalSizeBytes: 60000, compressedSizeBytes: 30000, savedBytes: 30000, savedPercent: 50,
  qualityPercent: 75, format: 'WebP', keptOriginal: false,
  originalPreview: 'data:image/png;base64,AAAA',
  preview: { type: 'image', dataUrl: 'data:image/webp;base64,BBBB' },
  download: { filename: 'compressed.webp', mimeType: 'image/webp', content: 'data:image/webp;base64,BBBB' }
};

describe('Phase 63 — file tools: presets', () => {
  it('the compressor offers Best quality, Recommended and Smallest file', () => {
    const labels = (T.examples || []).map((e) => e.label);
    for (const name of ['Best quality', 'Recommended', 'Smallest file']) {
      assert.ok(labels.some((l) => l.startsWith(name)), `${name} is offered`);
    }
  });
});

describe('Phase 63 — file tools: the result compares before and after', () => {
  it('a compressed result shows the original and the compressed picture with their sizes', () => {
    const v = T.present(output);
    assert.equal(v.customViewer, 'compare');
    assert.equal(v.customData.before.dataUrl, 'data:image/png;base64,AAAA');
    assert.equal(v.customData.before.bytes, 60000);
    assert.equal(v.customData.after.dataUrl, 'data:image/webp;base64,BBBB');
    assert.equal(v.customData.after.bytes, 30000);
    assert.equal(v.customData.savedPercent, 50);
    assert.ok(v.download, 'the download is still offered');
  });

  it('the run passes the original picture through so the comparison can show it', async () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const out = await T.run({ quality: 75, format: 'image/webp' }, { files: [{ name: 'a.png', type: 'image/png', size: 4, bytes, dataUrl }] });
    assert.equal(out.originalPreview, dataUrl);
  });
});
