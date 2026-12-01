/**
 * Phase 60: the mood palette generator. A base colour and a mood (comic, corporate, professional, minimal, ...) give
 * five roles. Text stays readable on the background (WCAG AA), moods differ in how strong their colours are, the same
 * input always gives the same palette, and a bad colour falls back to the default.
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
const { moodPaletteTool: T, MOODS } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/mood-palette.ts'));

const run = (mood, base = '#0F62FE') => T.run({ base, mood });
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => {
  const c = hexToRgb(h).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const sat = (h) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return 0;
  const d = max - min;
  return Math.round((l > 0.5 ? d / (2 - max - min) : d / (max + min)) * 100);
};

describe('Phase 60 — moods', () => {
  it('there are the moods people asked for', () => {
    for (const m of ['comic', 'corporate', 'professional', 'minimal', 'playful', 'elegant', 'calm', 'bold']) {
      assert.ok(MOODS.some((x) => x.value === m), `${m} is offered`);
    }
  });

  it('every mood gives five roles with valid colours', () => {
    for (const { value } of MOODS) {
      const out = run(value);
      assert.deepEqual(out.roles.map((r) => r.role), ['primary', 'secondary', 'accent', 'background', 'text']);
      for (const r of out.roles) assert.match(r.hex, /^#[0-9A-F]{6}$/, `${value} ${r.role}`);
    }
  });

  it('text is readable on the background for every mood (WCAG AA, 4.5:1 or more)', () => {
    for (const { value } of MOODS) {
      const out = run(value);
      const bg = out.roles.find((r) => r.role === 'background').hex;
      const text = out.roles.find((r) => r.role === 'text').hex;
      assert.ok(ratio(text, bg) >= 4.5, `${value}: ${ratio(text, bg).toFixed(2)}`);
      assert.equal(out.contrast.text, Number(ratio(text, bg).toFixed(2)));
    }
  });

  it('the main colour can carry a button: white text on it is readable (3:1 or more) for every mood and base', () => {
    for (const base of ['#0F62FE', '#F59E0B', '#FDE047', '#10B981']) {
      for (const { value } of MOODS) {
        const primary = run(value, base).roles.find((r) => r.role === 'primary').hex;
        assert.ok(ratio(primary, '#FFFFFF') >= 3, `${value} from ${base}: ${ratio(primary, '#FFFFFF').toFixed(2)}`);
      }
    }
  });

  it('comic is louder than minimal, and bold is louder than elegant', () => {
    const avg = (m) => run(m).roles.slice(0, 3).reduce((s, r) => s + sat(r.hex), 0) / 3;
    assert.ok(avg('comic') > avg('minimal') + 30, `comic ${avg('comic')} vs minimal ${avg('minimal')}`);
    assert.ok(avg('bold') > avg('elegant') + 20);
  });

  it('the same input always gives the same palette', () => {
    assert.deepEqual(run('corporate'), run('corporate'));
  });

  it('a bad colour falls back to the default blue', () => {
    assert.equal(T.run({ base: 'not-a-colour', mood: 'corporate' }).base, '#0F62FE');
  });
});

describe('Phase 60 — the result is shown as the palette', () => {
  it('the result has a palette viewer and CSS variables to copy', () => {
    const v = T.present(run('comic'));
    assert.equal(v.customViewer, 'mood-palette');
    assert.equal(v.customData.roles.length, 5);
    assert.match(v.copyText, /--primary: #[0-9A-F]{6};/);
    assert.match(v.headline, /comic/i);
  });
});
