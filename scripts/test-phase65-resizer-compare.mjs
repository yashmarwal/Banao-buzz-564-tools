/**
 * Phase 65: the image resizer shows its result as a comparison: the original and the resized picture side by side, with
 * their sizes in pixels. A resize does not save bytes, so it says what changed in words instead of a saving bar.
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
const { imageResizerTool: T } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/media-image.ts'));

const output = {
  targetWidth: 1200, targetHeight: 800, maintainAspectRatio: false, aspectRatio: '1.50:1',
  originalPreview: 'data:image/png;base64,AAAA', originalBytes: 60000, originalWidth: 2400, originalHeight: 1600,
  resizedBytes: 40000,
  preview: { type: 'image', dataUrl: 'data:image/jpeg;base64,BBBB' },
  download: { filename: 'resized.jpg', mimeType: 'image/jpeg', content: 'data:image/jpeg;base64,BBBB' }
};

describe('Phase 65 — the resizer compares before and after', () => {
  it('the result shows the original and the resized picture, with their pixel sizes and what changed', () => {
    const v = T.present(output);
    assert.equal(v.customViewer, 'compare');
    assert.equal(v.customData.before.dataUrl, 'data:image/png;base64,AAAA');
    assert.equal(v.customData.before.caption, '2400 × 1600 px');
    assert.equal(v.customData.after.dataUrl, 'data:image/jpeg;base64,BBBB');
    assert.equal(v.customData.after.caption, '1200 × 800 px');
    assert.equal(v.customData.savedPercent, null, 'a resize is not a saving');
    assert.match(v.customData.summaryText, /1200 × 800 px/);
    assert.ok(v.download);
  });

  it('a run keeps the original picture and its size so the comparison can show them', async () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const out = await T.run({ width: 300, height: 200, maintainAspect: false }, { files: [{ name: 'a.png', type: 'image/png', size: 4, bytes, dataUrl }] });
    assert.equal(out.originalPreview, dataUrl);
    assert.equal(out.originalBytes, 4);
  });
});
