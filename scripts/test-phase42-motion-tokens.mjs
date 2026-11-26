/**
 * Phase 42: one set of motion curves, and no property-blind transitions. The CSS tokens and the Framer Motion ones must
 * be the same numbers; no hand-typed curve may appear in a stylesheet rule; nothing may animate "all" properties;
 * exits leave on an ease-out curve.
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
const motion = jiti(path.resolve(root, 'apps/web/lib/motion.ts'));
const css = fs.readFileSync(path.resolve(root, 'apps/web/app/globals.css'), 'utf8');
const token = (name) => new RegExp(String.raw`--${name}:\s*cubic-bezier\(([^)]*)\)`).exec(css)?.[1].split(',').map(Number);

function sources(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.next-cloud', '.next-dev'].includes(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) sources(f, out); else if (/\.(tsx|ts)$/.test(e.name)) out.push(f);
  }
  return out;
}

describe('Phase 42 — motion curves are shared', () => {
  it('the four curves exist in the stylesheet', () => {
    assert.deepEqual(token('ease-out'), [0.23, 1, 0.32, 1]);
    assert.deepEqual(token('ease-in-out'), [0.77, 0, 0.175, 1]);
    assert.deepEqual(token('ease-drawer'), [0.32, 0.72, 0, 1]);
    assert.deepEqual(token('ease-pop'), [0.34, 1.56, 0.64, 1]);
  });

  it('the Framer Motion curves are the same numbers as the CSS ones', () => {
    assert.deepEqual([...motion.EASE_OUT], token('ease-out'));
    assert.deepEqual([...motion.EASE_POP], token('ease-pop'));
  });

  it('no stylesheet rule types a curve by hand: they all use the tokens (only a small press and the shake have literals)', () => {
    const literals = css.split('\n').filter((l) => /cubic-bezier\(/.test(l) && !/^\s*--ease-/.test(l));
    // the two deliberate one-offs: an 80 ms press on a small control, and the error shake's own curve
    assert.deepEqual(literals.map((l) => l.trim()), ['transition: transform 0.08s cubic-bezier(0.2, 0, 0, 1);', '.shake { animation: shake 380ms cubic-bezier(0.36, 0.07, 0.19, 0.97) both; }']);
  });

  it('things that leave (sheet, backdrop, dialog, notice, drawer) use ease-out, never ease-in', () => {
    for (const cls of ['sheet-exit', 'backdrop-out', 'modal-out', 'banner-out', 'drawer-out', 'palette-out']) {
      const rule = new RegExp(String.raw`\.${cls}\s*\{[^}]*\}`).exec(css)?.[0] ?? '';
      assert.ok(rule, cls);
      assert.ok(/var\(--ease-out\)|ease-out/.test(rule), `${cls} must ease out: ${rule}`);
      assert.ok(!/ease-in\b|cubic-bezier\(0\.4/.test(rule), `${cls} must not ease in: ${rule}`);
    }
    assert.ok(!/ease-in\b/.test(css.replace(/ease-in-out/g, '')), 'no ease-in anywhere in the stylesheet');
    const recents = fs.readFileSync(path.resolve(root, 'apps/web/components/studio/mobile/RecentsScreen.tsx'), 'utf8');
    assert.ok(!/easeIn\b/.test(recents));
  });
});

describe('Phase 42 — transitions name what they animate', () => {
  it('no component uses transition-all (it animates properties nobody meant to)', () => {
    const hits = sources(path.resolve(root, 'apps/web')).filter((f) => /transition-all|transition:\s*['"]?all\b/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(root, f));
    assert.deepEqual(hits, []);
  });

  it('every hand-written CSS hover rule sits inside a (hover: hover) media query', () => {
    const lines = css.split('\n');
    let depth = 0; let hoverDepth = -1;
    const loose = [];
    lines.forEach((l, i) => {
      if (/@media[^{]*hover:\s*hover[^{]*\{/.test(l) && hoverDepth < 0) hoverDepth = depth;
      if (/:hover\s*\{|:hover,/.test(l) && hoverDepth < 0 && !/\.dark \.bg-accent/.test(l)) loose.push(`${i + 1}: ${l.trim()}`);
      depth += (l.match(/\{/g) || []).length - (l.match(/\}/g) || []).length;
      if (hoverDepth >= 0 && depth <= hoverDepth) hoverDepth = -1;
    });
    assert.deepEqual(loose, []);
    assert.match(fs.readFileSync(path.resolve(root, 'apps/web/tailwind.config.js'), 'utf8'), /hoverOnlyWhenSupported:\s*true/);
  });

  it('things done many times a day do not animate: the palette only fades, a tab switch has no animation class, the grid has no layout animation', () => {
    assert.match(css, /\.palette-in \{ animation: palette-in 100ms/);
    assert.ok(!fs.readFileSync(path.resolve(root, 'apps/web/components/studio/StudioShell.tsx'), 'utf8').includes("'view-in'"));
    const home = fs.readFileSync(path.resolve(root, 'apps/web/app/page.tsx'), 'utf8');
    assert.ok(!/<m\.div[^>]*\blayout\b/.test(home.slice(home.indexOf('displayedTools.map'), home.indexOf('displayedTools.map') + 400)), 'the grid cards must not use layout animation');
    assert.match(css, /\.page-in \{ animation: page-in 160ms/);
  });
});

describe('Phase 42 — the lazy animation setup is never bypassed', () => {
  it('no component renders the full "motion" component: under LazyMotion (strict) only "m" is allowed', () => {
    const hits = sources(path.resolve(root, 'apps/web')).filter((f) => /<\/?motion\.[a-z]/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(root, f));
    assert.deepEqual(hits, []);
  });

  it('the page fade releases the page when it ends, so fixed things (dock, banners) stay on the screen', () => {
    const rule = /\.page-in \{[^}]*\}/.exec(css)?.[0] ?? '';
    assert.ok(/backwards/.test(rule) && !/(both|forwards)/.test(rule), rule);
  });
});
