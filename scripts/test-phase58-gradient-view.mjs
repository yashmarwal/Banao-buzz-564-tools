/**
 * Phase 58: the CSS gradient tool shows the gradient itself (a live swatch with its CSS under it), not just text.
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
const { cssGradientGeneratorTool } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/design-games.ts'));

const view = (inputs) => cssGradientGeneratorTool.present(cssGradientGeneratorTool.run(inputs));

describe('Phase 58 — the gradient is shown as a picture', () => {
  it('a linear gradient gets a gradient viewer with a live background and the CSS', () => {
    const v = view({ type: 'linear', angle: 135, color1: '#0F62FE', color2: '#10B981' });
    assert.equal(v.customViewer, 'gradient');
    assert.equal(v.customData.background, 'linear-gradient(135deg, #0F62FE 0%, #10B981 100%)');
    assert.equal(v.customData.css, 'background: linear-gradient(135deg, #0F62FE 0%, #10B981 100%);');
  });

  it('radial and conic gradients get their own background', () => {
    assert.equal(view({ type: 'radial', color1: '#F59E0B', color2: '#EF4444' }).customData.background,
      'radial-gradient(circle at center, #F59E0B 0%, #EF4444 100%)');
    assert.equal(view({ type: 'conic', angle: 45, color1: '#000000', color2: '#ffffff' }).customData.background,
      'conic-gradient(from 45deg at 50% 50%, #000000 0deg, #ffffff 360deg)');
  });

  it('the headline is a plain sentence, not the CSS', () => {
    const v = view({ type: 'linear', angle: 90, color1: '#111111', color2: '#eeeeee' });
    assert.doesNotMatch(v.headline, /background:|linear-gradient/);
    assert.match(v.headline, /linear/i);
  });

  it('copy still gives the CSS', () => {
    const v = view({ type: 'linear', angle: 135, color1: '#0F62FE', color2: '#10B981' });
    assert.equal(v.copyText, v.customData.css);
  });
});
