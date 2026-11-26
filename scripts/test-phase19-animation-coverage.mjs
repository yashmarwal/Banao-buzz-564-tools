/**
 * Phase 19: nothing in the app just snaps. Appearing, disappearing, opening and closing all animate, and every
 * animation is switched off for people who ask for less motion. These pin the places that used to snap; the real
 * movement is exercised in the browser (tests/motion.spec.ts).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);
const lacks = (src, s) => assert.ok(!src.includes(s), `must not contain: ${s}`);
const web = 'apps/web';

describe('Phase 19 — shared building blocks', () => {
  it('useDelayedUnmount keeps something on screen for its exit animation, and not at all for reduced motion', () => {
    const src = read(`${web}/hooks/useDelayedUnmount.ts`);
    for (const s of ['export function useDelayedUnmount', 'prefers-reduced-motion: reduce', 'setTimeout', 'closing']) has(src, s);
  });

  it('Collapse and Disclosure animate open and shut, keep content in the page, and are accessible', () => {
    const c = read(`${web}/components/ui/Collapse.tsx`);
    for (const s of ['collapse-grid', 'data-open', 'aria-hidden={!open}', 'inert={!open}']) has(c, s);
    const d = read(`${web}/components/ui/Disclosure.tsx`);
    for (const s of ['aria-expanded={open}', 'aria-controls', '<Collapse', 'rotate-180', 'type="button"']) has(d, s);
  });

  it('Reveal never hides what is already on screen at load, and respects reduced motion', () => {
    const src = read(`${web}/components/motion/Reveal.tsx`);
    for (const s of ['IntersectionObserver', 'prefers-reduced-motion: reduce', 'window.innerHeight', 'data-reveal']) has(src, s);
  });

  it('the stylesheet has every animation, and switches each off for reduced motion', () => {
    const css = read(`${web}/app/globals.css`);
    const part2 = css.slice(css.indexOf('Motion kit, part 2'));
    for (const cls of ['.page-in', '.modal-in', '.modal-out', '.banner-in', '.banner-out', '.drawer-out', '.stagger-in', '.reveal', '.collapse-grid', '.shake', '.skeleton', '.lift']) has(part2, cls);
    const reduce = part2.slice(part2.indexOf('prefers-reduced-motion'));
    for (const cls of ['.page-in', '.modal-in', '.modal-out', '.banner-in', '.banner-out', '.drawer-out', '.stagger-in > *', '.shake', '.skeleton', '.reveal', '.collapse-grid', '.lift']) has(reduce, cls);
    // twelve staggered steps, then the rest arrive together
    for (let i = 1; i <= 12; i++) has(part2, `.stagger-in > *:nth-child(${i})`);
  });

  it('every page eases in: a template wraps each route', () => {
    has(read(`${web}/app/template.tsx`), 'page-in');
  });
});

describe('Phase 19 — places that used to snap now animate', () => {
  it('dialogs fade and pop open and close (the dead animate-in classes are gone)', () => {
    // The search palette is opened many times a day, so it only fades quickly (palette-in/out); the occasional dialogs pop.
    for (const [f, inClass, outClass] of [['AuthModal', 'modal-in', 'modal-out'], ['RequestToolModal', 'modal-in', 'modal-out'], ['CommandPalette', 'palette-in', 'palette-out']]) {
      const src = read(`${web}/components/${f}.tsx`);
      for (const s of ['useDelayedUnmount', inClass, outClass, 'backdrop-in', 'backdrop-out', 'inert={closing}']) has(src, s);
      lacks(src, 'animate-in');
    }
  });

  it('notices slide up and away', () => {
    const sw = read(`${web}/components/ServiceWorkerUpdateBanner.tsx`);
    for (const s of ['banner-in', 'banner-out', 'useDelayedUnmount']) has(sw, s);
    lacks(sw, 'animate-in');
    lacks(sw, 'animate-spin-slow');
    has(read(`${web}/components/DevAuthBanner.tsx`), 'banner-in');
  });

  it('the website menu, FAQ, rail and category lists open smoothly instead of snapping', () => {
    has(read(`${web}/components/Navbar.tsx`), '<Collapse open={mobileMenuOpen}');
    has(read(`${web}/components/studio/Rail.tsx`), '<Collapse open={isOpen}');
    has(read(`${web}/components/studio/mobile/ToolsSheet.tsx`), '<Collapse open={isOpen}');
    const page = read(`${web}/app/tool/[slug]/page.tsx`);
    for (const s of ['<Disclosure', '<Reveal', 'stagger-in']) has(page, s);
    lacks(page, '<details');
    lacks(page, '<summary');
  });

  it('the home page reveals sections as you scroll and staggers its grids', () => {
    const home = read(`${web}/app/page.tsx`);
    assert.ok((home.match(/<Reveal>/g) || []).length >= 5, 'sections reveal on scroll');
    assert.ok((home.match(/stagger-in/g) || []).length >= 3, 'grids stagger');
  });

  it('results: details cards arrive in turn, the table slides open, errors shake, field errors ease in, files pop in', () => {
    const r = read(`${web}/components/surfaces/ResultViewRenderer.tsx`);
    for (const s of ['stagger-in', '<Collapse open={tableExpanded}']) has(r, s);
    lacks(r, '{tableExpanded && (');
    const e = read(`${web}/components/ToolErrorState.tsx`);
    for (const s of ['shake', 'view-in']) has(e, s);
    const f = read(`${web}/components/surfaces/AutoGeneratedToolForm.tsx`);
    for (const s of ['view-in text-xs text-rose-600', 'pop-in flex items-center gap-1.5']) has(f, s);
  });

  it('removing things animates: Tray rows slide out, the drawer slides away, tabs shrink, and focus skips the leaving row', () => {
    const tray = read(`${web}/components/studio/TrayDrawer.tsx`);
    for (const s of ['AnimatePresence', '<m.li', 'drawer-out', 'useDelayedUnmount', 'data-tray-id']) has(tray, s);
    const tabs = read(`${web}/components/studio/TabStrip.tsx`);
    for (const s of ['AnimatePresence', '<m.div', 'exit=']) has(tabs, s);
  });

  it('small feedback: the heart pops when you save, the theme icon swaps with a pop, loading shimmers', () => {
    const fav = read(`${web}/app/tool/[slug]/FavouriteButton.tsx`);
    for (const s of ['popped', 'bump']) has(fav, s);
    has(read(`${web}/components/ThemeToggle.tsx`), 'pop-in');
    has(read(`${web}/components/studio/StudioApp.tsx`), 'skeleton');
  });

  it('Recipes and the phone sheets stagger their items in', () => {
    has(read(`${web}/components/studio/PlaybookStudio.tsx`), 'stagger-in');
    has(read(`${web}/components/studio/mobile/SendSheet.tsx`), 'stagger-in');
    has(read(`${web}/components/studio/StudioEmptyState.tsx`), 'view-in');
  });
});
