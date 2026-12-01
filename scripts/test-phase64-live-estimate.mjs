/**
 * Phase 64: a file tool can say what its result will be before the person presses the button. The image compressor's
 * estimate is the same size the compression produces, with no file it says nothing, and it reads as one plain line.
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

const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const file = { name: 'a.png', type: 'image/png', size: bytes.length, bytes, dataUrl: 'data:image/png;base64,iVBORw0KGgo=' };

describe('Phase 64 — the estimate before running', () => {
  it('there is an estimate function for the compressor', () => {
    assert.equal(typeof T.estimate, 'function');
  });

  it('with no file it says nothing', async () => {
    assert.equal(await T.estimate({ quality: 75, format: 'image/webp' }, { files: [] }), null);
  });

  it('with a file it gives the size the compression will produce, and one plain line', async () => {
    const inputs = { quality: 50, format: 'image/webp' };
    const est = await T.estimate(inputs, { files: [file] });
    const real = await T.run(inputs, { files: [file] });
    assert.equal(est.originalSizeBytes, real.originalSizeBytes);
    assert.equal(est.estimatedBytes, real.compressedSizeBytes);
    // a tiny file cannot be made smaller, so the estimate may say the original is kept; both lines are honest
    assert.match(est.text, /^(Estimated [\d.]+ KB after compression|Already as small as it can get)/);
  });
});
