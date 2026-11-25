/**
 * Phase 15 Verification Suite: Mobile Studio (step D)
 * Pure helpers are tested for real behavior; component wiring is asserted on source.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.resolve(rootDir, rel));
const has = (src, s, msg) => assert.ok(src.includes(s), msg || `expected to find: ${s}`);
const lacks = (src, s, msg) => assert.ok(!src.includes(s), msg || `expected NOT to find: ${s}`);
const importTs = (rel) => import(pathToFileURL(path.resolve(rootDir, rel)).href);

describe('Phase 15 — Task 1: state shared by desktop and mobile', () => {
  it('the shared pieces exist', () => {
    for (const f of [
      'apps/web/hooks/useStudioWorkspace.ts',
      'apps/web/hooks/useToolLibrary.ts',
      'apps/web/components/studio/StudioEmptyState.tsx',
      'apps/web/lib/studio/registry.ts'
    ]) assert.ok(exists(f), `${f} missing`);
  });

  it('useStudioWorkspace owns tabs, persistence, the Tray and prefills', () => {
    const hook = read('apps/web/hooks/useStudioWorkspace.ts');
    for (const s of ['export function useStudioWorkspace', 'workspaceReducer', 'restoreWorkspace', 'serializeWorkspace',
      'STUDIO_STORAGE_KEY', 'trayReducer', 'prefillFor', 'targetField', 'history.replaceState', 'dropPrefill', 'sendTo', 'closeTab']) has(hook, s);
  });

  it('useToolLibrary owns Pinned/Recent storage and its change events', () => {
    const hook = read('apps/web/hooks/useToolLibrary.ts');
    for (const s of ['export function useToolLibrary', 'banao_favourites_v1', 'banao_recents_v1', 'banao-favourites-changed', 'banao-recents-changed']) has(hook, s);
  });

  it('StudioShell and Rail consume them instead of owning that state', () => {
    const shell = read('apps/web/components/studio/StudioShell.tsx');
    has(shell, 'useStudioWorkspace(');
    has(shell, '<StudioEmptyState');
    lacks(shell, 'useReducer(workspaceReducer');
    lacks(shell, 'useReducer(trayReducer');
    const rail = read('apps/web/components/studio/Rail.tsx');
    has(rail, 'useToolLibrary(');
    lacks(rail, 'function readList(');
  });

  it('the tool lookup keeps one stable object per slug in a single shared place', () => {
    const reg = read('apps/web/lib/studio/registry.ts');
    for (const s of ['toolCache', 'export const openableTool', 'export function studioToolList', 'STARTER_SLUGS']) has(reg, s);
  });
});

describe('Phase 15 — Task 2: sheet and device rules (real behavior)', async () => {
  const sheet = await importTs('apps/web/lib/ui/sheet.ts').catch(() => ({}));
  const { shouldDismissSheet, shouldUseMobileShell } = sheet;

  it('a small or slow drag does not dismiss a sheet; a long drag or a quick flick does', () => {
    assert.equal(shouldDismissSheet(20, 0.1, 500), false);
    assert.equal(shouldDismissSheet(174, 0.1, 500), false); // 34.8% of the height
    assert.equal(shouldDismissSheet(175, 0, 500), true); // 35%
    assert.equal(shouldDismissSheet(100, 0.6, 500), true); // short but fast
    assert.equal(shouldDismissSheet(60, 0.9, 500), false); // fast but too short to mean it
  });

  it('dragging up or not at all never dismisses', () => {
    assert.equal(shouldDismissSheet(-50, 2, 500), false);
    assert.equal(shouldDismissSheet(0, 5, 500), false);
  });

  it('phones get the mobile Studio, including a phone held sideways; desktops and tablets do not', () => {
    const env = (width, height, coarsePointer) => ({ width, height, coarsePointer });
    assert.equal(shouldUseMobileShell(env(390, 844, true)), true);
    assert.equal(shouldUseMobileShell(env(767, 900, false)), true);
    assert.equal(shouldUseMobileShell(env(768, 1024, true)), false);
    assert.equal(shouldUseMobileShell(env(1024, 768, true)), false);
    assert.equal(shouldUseMobileShell(env(1440, 900, false)), false);
    assert.equal(shouldUseMobileShell(env(844, 390, true)), true); // phone in landscape
    assert.equal(shouldUseMobileShell(env(844, 390, false)), false); // a short desktop window is not a phone
  });
});

describe('Phase 15 — Task 2: primitives wiring', () => {
  it('Escape still closes a sheet when focus has dropped to the page, and only the topmost sheet answers', () => {
    const src = read('apps/web/components/ui/BottomSheet.tsx');
    has(src, "document.addEventListener('keydown'");
    has(src, "document.removeEventListener('keydown'");
    has(src, '[role="dialog"][aria-modal="true"]'); // topmost check keeps Send-over-Tray closing one at a time
    assert.match(src, /dialogs\[dialogs\.length - 1\] !== panel\) return/);
  });

  it('BottomSheet is an accessible modal dialog with drag, Escape, focus handling and reduced motion', () => {
    const src = read('apps/web/components/ui/BottomSheet.tsx');
    for (const s of ['export function BottomSheet', 'role="dialog"', 'aria-modal="true"', 'aria-labelledby', 'Escape',
      'shouldDismissSheet', 'visualViewport', 'safe-area-inset-bottom', 'previouslyFocused']) has(src, s);
    has(read('apps/web/app/globals.css'), 'prefers-reduced-motion');
  });

  it('ResultPanel can hide its own action buttons so a host can show big ones', () => {
    has(read('apps/web/components/tool/ResultPanel.tsx'), 'hideActions');
  });

  it('the save button has an icon-only form for tight headers', () => {
    has(read('apps/web/app/tool/[slug]/FavouriteButton.tsx'), 'iconOnly');
  });

  it('the dev banner never overlaps the phone bottom nav', () => {
    has(read('apps/web/components/DevAuthBanner.tsx'), 'hidden md:block');
  });
});

describe('Phase 15 — Task 3: after a run, where to look (real behavior)', async () => {
  const mv = await importTs('apps/web/lib/studio/mobileView.ts').catch(() => ({}));
  const { nextViewAfterRun } = mv;

  it('a result shows the Result view', () => {
    assert.equal(nextViewAfterRun({ hadOutput: true, hadError: false, hasFieldErrors: false }), 'result');
  });

  it('a mistake in one field keeps you on the inputs, where the message is', () => {
    assert.equal(nextViewAfterRun({ hadOutput: false, hadError: true, hasFieldErrors: true }), 'input');
    assert.equal(nextViewAfterRun({ hadOutput: true, hadError: false, hasFieldErrors: true }), 'input');
  });

  it('any other failure shows the Result view, which explains what to do', () => {
    assert.equal(nextViewAfterRun({ hadOutput: false, hadError: true, hasFieldErrors: false }), 'result');
  });

  it('nothing happened, nothing changes', () => {
    assert.equal(nextViewAfterRun({ hadOutput: false, hadError: false, hasFieldErrors: false }), 'input');
  });
});

describe('Phase 15 — Task 3: mobile Studio wiring', () => {
  const dir = 'apps/web/components/studio/mobile';

  it('all the pieces exist', () => {
    for (const f of ['MobileStudio', 'MobileToolPanel', 'SwitcherButton', 'SwitcherSheet', 'ToolsSheet', 'TraySheet', 'SendSheet', 'MeSheet']) {
      assert.ok(exists(`${dir}/${f}.tsx`), `${f}.tsx missing`);
    }
    for (const f of ['apps/web/hooks/useSendableItems.ts', 'apps/web/lib/studio/mobileView.ts']) assert.ok(exists(f), `${f} missing`);
  });

  it('MobileStudio is one fixed-height column with inert background while a sheet is open', () => {
    const src = read(`${dir}/MobileStudio.tsx`);
    for (const s of ['useStudioWorkspace(', 'StudioActionsContext.Provider', 'h-[100dvh]', 'inert=', 'env(safe-area-inset-top)',
      '<SwitcherSheet', '<ToolsSheet', '<TraySheet', '<MeSheet', '<StudioEmptyState', 'PanelActiveContext.Provider']) has(src, s);
    lacks(src, 'MobileNav'); // the four-item bottom nav is gone: one menu button replaces it
  });

  it('MobileToolPanel reuses the shared run logic and components and has no run logic of its own', () => {
    const src = read(`${dir}/MobileToolPanel.tsx`);
    for (const s of ['useToolSession(', '<ToolInputPane', 'hideActions', '<ResultPanel', 'nextViewAfterRun', 'useSendableItems(',
      'role="tablist"', 'aria-selected']) has(src, s);
    lacks(src, 'runToolEngine(');
    lacks(src, 'executeTool(');
  });

  it('one thumb-sized menu button opens the tools menu and says how many tools are open', () => {
    const src = read(`${dir}/SwitcherButton.tsx`);
    for (const s of ['h-14 w-14', 'aria-haspopup="dialog"', 'Tools menu,', 'count']) has(src, s);
    // it lives in the tool's own action bar, so it is always at thumb height beside the main action
    const panel = read(`${dir}/MobileToolPanel.tsx`);
    for (const s of ['<SwitcherButton', 'onOpenSwitcher', 'tabCount']) has(panel, s);
  });

  it('the menu popup shows open tools as cards (switch or close), recents, search, Tray, Recipes and settings', () => {
    const src = read(`${dir}/SwitcherSheet.tsx`);
    for (const s of ['title="Your tools"', 'aria-label={`Close ${title}`}', 'aria-current', 'Find a tool', 'Recent tools', 'onOpenTray', 'onOpenRecipes', 'onOpenMe', 'AnimatePresence']) has(src, s);
  });

  it('the sheets cover browse/search, open tabs, the Tray, Send to and account', () => {
    has(read(`${dir}/ToolsSheet.tsx`), 'searchToolsSmart');
    has(read(`${dir}/ToolsSheet.tsx`), 'type="search"');
    const send = read(`${dir}/SendSheet.tsx`);
    for (const s of ['Keep in Tray', 'Open in another tool', 'compatibleTools']) has(send, s);
    for (const s of ['Sign in', 'Sign out', '/legal/privacy']) has(read(`${dir}/MeSheet.tsx`), s);
    has(read(`${dir}/TraySheet.tsx`), 'TrayList');
  });

  it('StudioApp picks the shell once, never swaps on resize or rotation, and no longer uses the old mobile shell', () => {
    const src = read('apps/web/components/studio/StudioApp.tsx');
    has(src, 'shouldUseMobileShell');
    has(src, '<MobileStudio');
    lacks(src, 'MobileNativeShell');
    lacks(src, "addEventListener('resize'");
  });

  it('the Send logic is shared, not copied: useSendableItems owns resolving a result into Tray items', () => {
    const hook = read('apps/web/hooks/useSendableItems.ts');
    for (const s of ['export function useSendableItems', 'resultToTrayItems', 'arrayBuffer()', 'setSendable([])', 'export const newId']) has(hook, s);
    const desk = read('apps/web/components/studio/StudioToolPanel.tsx');
    has(desk, 'useSendableItems(');
    lacks(desk, 'resultToTrayItems(');
  });

  it('shared components gained what the phone needs', () => {
    has(read('apps/web/components/tool/ToolInputPane.tsx'), 'hideActions');
    const drawer = read('apps/web/components/studio/TrayDrawer.tsx');
    for (const s of ['export function TrayList', 'onSendRequest']) has(drawer, s);
  });
});

describe('Phase 15 — Polish found by using it on a phone', () => {
  it('a result embedded in a phone card has no desktop top rule or extra padding', () => {
    has(read('apps/web/components/tool/ResultPanel.tsx'), "hideActions ? '' : 'pt-6 border-t border-border-subtle'");
  });

  it("Next's dev badge is off, so it can never sit on top of the bottom nav while testing", () => {
    has(read('apps/web/next.config.js'), 'devIndicators: false');
  });
});

describe('Phase 15 — Task 4: theme (real behavior)', async () => {
  const theme = await importTs('apps/web/lib/theme.ts').catch(() => ({}));
  const { parseTheme, resolveTheme, THEME_STORAGE_KEY } = theme;

  it('uses the storage key the README promised', () => {
    assert.equal(THEME_STORAGE_KEY, 'banao_theme_v1');
  });

  it('parseTheme accepts the three choices and falls back to light for anything else', () => {
    for (const v of ['light', 'dark', 'system']) assert.equal(parseTheme(v), v);
    for (const v of [null, undefined, '', 'blue', 'DARK', 42, {}, []]) assert.equal(parseTheme(v), 'light', String(v));
  });

  it('resolveTheme follows the device only for "system"', () => {
    assert.equal(resolveTheme('light', true), 'light');
    assert.equal(resolveTheme('dark', false), 'dark');
    assert.equal(resolveTheme('system', true), 'dark');
    assert.equal(resolveTheme('system', false), 'light');
  });
});

describe('Phase 15 — Task 4: theme wiring', () => {
  it('the choice is applied before first paint so there is no flash', () => {
    const layout = read('apps/web/app/layout.tsx');
    has(layout, 'banao_theme_v1');
    has(layout, "classList.add('dark')");
    has(layout, 'suppressHydrationWarning');
  });

  it('useTheme saves the choice, toggles the dark class and follows the device in system mode', () => {
    const hook = read('apps/web/hooks/useTheme.ts');
    for (const s of ['export function useTheme', 'THEME_STORAGE_KEY', "classList.toggle('dark'", 'prefers-color-scheme: dark', 'theme-color']) has(hook, s);
  });

  it('the Me sheet has an Appearance choice and the desktop nav has a toggle', () => {
    const me = read('apps/web/components/studio/mobile/MeSheet.tsx');
    for (const s of ['Appearance', 'role="radiogroup"', 'Light', 'Dark', 'System', 'useTheme(']) has(me, s);
    has(read('apps/web/components/Navbar.tsx'), 'ThemeToggle');
    assert.ok(exists('apps/web/components/ThemeToggle.tsx'));
  });
});

describe('Phase 15 — Dark theme and result polish found by looking at it', () => {
  const css = read('apps/web/app/globals.css');
  const darkBlock = css.slice(css.indexOf('.dark {'));
  const token = (name) => {
    const at = darkBlock.indexOf(`${name}:`);
    return darkBlock.slice(at + name.length + 1, at + name.length + 12).trim().slice(0, 7);
  };
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it('white text on the dark accent would fail contrast; ink text passes, and the CSS uses ink', () => {
    const accent = token('--brand-cobalt');
    const ink = token('--pop-ink');
    assert.match(accent, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(contrast(accent, '#FFFFFF') < 4.5, 'white on the dark accent is below AA, so it must not be used');
    assert.ok(contrast(accent, ink) >= 4.5, `ink on the dark accent must pass AA, got ${contrast(accent, ink).toFixed(2)}`);
    has(css, '.dark .bg-accent');
  });

  it('the active desktop tab stays visible in dark mode (a black border on near-black is invisible)', () => {
    has(read('apps/web/components/studio/TabStrip.tsx'), 'dark:border-pop-sun');
  });

  it('the phone panel does not let the tool page auto-scroll fight its own scroll-to-top', () => {
    const hook = read('apps/web/hooks/useToolSession.ts');
    has(hook, 'scrollToResult = true');
    has(read('apps/web/components/studio/mobile/MobileToolPanel.tsx'), 'scrollToResult: false');
  });
});

describe('Phase 15 — review fixes', () => {
  const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);

  it('the theme hook starts from the real OS setting so "System" never flashes light', () => {
    const src = read('apps/web/hooks/useTheme.ts');
    assert.match(src, /useState\(\(\) => typeof window !== 'undefined' && window\.matchMedia\(DARK_QUERY\)\.matches\)/);
    assert.ok(!/useState\(false\)/.test(src), 'systemDark must not start at false');
  });

  it('the sign-in modal manages focus: in, trapped, Escape, back; close target is 44px', () => {
    const src = read('apps/web/components/AuthModal.tsx');
    for (const s of ["e.key === 'Escape'", "e.key !== 'Tab'", 'h-11 w-11', 'opener.focus()', 'requestAnimationFrame']) has(src, s);
  });

  it('sheets hand focus over to each other and rescue focus that falls to the page', () => {
    const src = read('apps/web/components/ui/BottomSheet.tsx');
    for (const s of ['handoffOpener', 'new MutationObserver', 'panel.focus()']) has(src, s);
  });

  it('closing a tab never pulls focus out of an open sheet', () => {
    has(read('apps/web/hooks/useStudioWorkspace.ts'), '[role="dialog"][aria-modal="true"]');
  });

  it('the shortcut is off while a sheet is open; the Tools sheet forgets its search; iOS no-zoom covers touch screens of any width', () => {
    has(read('apps/web/components/studio/mobile/MobileStudio.tsx'), 'active={isActive && sheet === null}');
    has(read('apps/web/components/studio/mobile/ToolsSheet.tsx'), "if (!open) setQuery('')");
    has(read('apps/web/app/globals.css'), '@media (max-width: 768px), (pointer: coarse)');
    has(read('apps/web/app/layout.tsx'), "interactiveWidget: 'resizes-content'");
  });

  it('the missing-file message no longer points at an upload box that is on another phone view', () => {
    const src = read('apps/web/hooks/useToolSession.ts');
    assert.ok(!src.includes('upload area above'));
  });
});

describe('Phase 15 — motion kit', () => {
  it('shared timing and springs live in one place, the provider respects reduced motion, and the engine loads lazily', () => {
    const lib = read('apps/web/lib/motion.ts');
    for (const name of ['EASE_OUT', 'SPRING', 'riseIn', 'stagger', 'slideIn', 'press']) has(lib, `export const ${name}`);
    const root = read('apps/web/components/motion/MotionRoot.tsx');
    for (const s of ['reducedMotion="user"', 'LazyMotion', "import('./features')", 'strict']) has(root, s);
    has(read('apps/web/components/motion/features.ts'), 'domMax');
    has(read('apps/web/app/layout.tsx'), '<MotionRoot>');
  });

  it('the custom CSS animations exist and every one is switched off for reduced motion', () => {
    const css = read('apps/web/app/globals.css');
    const kit = css.slice(css.indexOf('Motion kit'));
    for (const cls of ['.view-in', '.sheet-exit', '.backdrop-in', '.backdrop-out', '.bump', '.check-draw', '.btn-working', '.pop-in', '.drawer-in', '.soft-pulse']) has(kit, cls);
    const reduce = kit.slice(kit.indexOf('prefers-reduced-motion'));
    for (const cls of ['.view-in', '.sheet-exit', '.bump', '.pop-in', '.drawer-in', '.btn-working', '.soft-pulse', '.check-draw']) has(reduce, cls);
  });

  it('sheets animate out and stay out of the way while they do', () => {
    const src = read('apps/web/components/ui/BottomSheet.tsx');
    for (const s of ["'sheet-exit'", "'backdrop-out'", 'data-closing', 'inert={closing}', ':not([data-closing])', 'setTimeout(() => setMounted(false), 200)']) has(src, s);
  });
});

describe('Phase 15 — desktop motion', () => {
  it('tabs pop in, the Tray drawer slides in, rows arrive, the count bumps, and the active panel fades up', () => {
    const tabs = read('apps/web/components/studio/TabStrip.tsx');
    for (const s of ['pop-in', 'bump', 'soft-pulse', 'trayAttention']) has(tabs, s);
    const drawer = read('apps/web/components/studio/TrayDrawer.tsx');
    for (const s of ['drawer-in', 'view-in', 'AnimatedCheck']) has(drawer, s);
    has(read('apps/web/components/studio/StudioShell.tsx'), "active ? 'view-in'");
    has(read('apps/web/components/tool/ToolInputPane.tsx'), 'btn-working');
    has(read('apps/web/components/tool/ResultPanel.tsx'), 'rise-in');
    has(read('apps/web/components/tool/ResultPanel.tsx'), 'AnimatedCheck');
  });
});
