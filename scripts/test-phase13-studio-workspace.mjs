/**
 * Phase 13 Verification Suite: Studio workspace (step B)
 * The reducer is tested for real behavior; component wiring is asserted on source.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.resolve(rootDir, rel));
const ws = await import(pathToFileURL(path.resolve(rootDir, 'apps/web/lib/studio/workspace.ts')).href);
const {
  MAX_TABS, EMPTY_WORKSPACE, RECIPES_TAB, toolTab, workspaceReducer: reduce,
  serializeWorkspace, restoreWorkspace
} = ws;

const open = (s, slug) => reduce(s, { type: 'open', tab: toolTab(slug) });
const openAll = (slugs) => slugs.reduce(open, EMPTY_WORKSPACE);
const ids = (s) => s.tabs.map((t) => t.id);
const known = () => true;

describe('Phase 13 — Task 1: workspace reducer', () => {
  it('toolTab and RECIPES_TAB have stable ids', () => {
    assert.deepEqual(toolTab('pdf-merger'), { id: 'tool:pdf-merger', kind: 'tool', slug: 'pdf-merger' });
    assert.deepEqual(RECIPES_TAB, { id: 'recipes', kind: 'recipes' });
    assert.equal(MAX_TABS, 8);
  });

  it('open appends and activates a new tab', () => {
    const s = open(EMPTY_WORKSPACE, 'a');
    assert.deepEqual(ids(s), ['tool:a']);
    assert.equal(s.activeId, 'tool:a');
  });

  it('opening an already open tool activates it without duplicating', () => {
    const s = open(openAll(['a', 'b', 'c']), 'a');
    assert.deepEqual(ids(s), ['tool:a', 'tool:b', 'tool:c']);
    assert.equal(s.activeId, 'tool:a');
  });

  it('the 9th tab evicts the oldest NON-active tab', () => {
    let s = openAll(['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8']);
    s = reduce(s, { type: 'activate', id: 'tool:t2' });
    s = open(s, 't9');
    assert.equal(s.tabs.length, 8);
    assert.deepEqual(ids(s), ['tool:t2', 'tool:t3', 'tool:t4', 'tool:t5', 'tool:t6', 'tool:t7', 'tool:t8', 'tool:t9']);
    assert.equal(s.activeId, 'tool:t9');
  });

  it('never evicts the active tab even when it is the oldest', () => {
    let s = openAll(['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8']);
    s = reduce(s, { type: 'activate', id: 'tool:t1' });
    s = open(s, 't9');
    assert.ok(ids(s).includes('tool:t9'));
    assert.equal(s.tabs.length, 8);
    assert.ok(!ids(s).includes('tool:t2'), 'oldest non-active (t2) is the one evicted');
  });

  it('close of the active tab activates the right neighbor, else the left, else null', () => {
    let s = openAll(['a', 'b', 'c']);
    s = reduce(s, { type: 'activate', id: 'tool:b' });
    s = reduce(s, { type: 'close', id: 'tool:b' });
    assert.equal(s.activeId, 'tool:c');
    s = reduce(s, { type: 'close', id: 'tool:c' });
    assert.equal(s.activeId, 'tool:a');
    s = reduce(s, { type: 'close', id: 'tool:a' });
    assert.deepEqual(s, { tabs: [], activeId: null });
  });

  it('closing a non-active tab keeps the active one; unknown id changes nothing', () => {
    const s = openAll(['a', 'b', 'c']);
    const closed = reduce(s, { type: 'close', id: 'tool:a' });
    assert.deepEqual(ids(closed), ['tool:b', 'tool:c']);
    assert.equal(closed.activeId, 'tool:c');
    assert.equal(reduce(s, { type: 'close', id: 'tool:zzz' }), s);
  });

  it('activate ignores unknown ids', () => {
    const s = openAll(['a']);
    assert.equal(reduce(s, { type: 'activate', id: 'tool:nope' }), s);
  });

  it('cycle wraps in both directions and is a no-op with no tabs', () => {
    let s = openAll(['a', 'b', 'c']); // active c
    s = reduce(s, { type: 'cycle', dir: 1 });
    assert.equal(s.activeId, 'tool:a');
    s = reduce(s, { type: 'cycle', dir: -1 });
    assert.equal(s.activeId, 'tool:c');
    assert.equal(reduce(EMPTY_WORKSPACE, { type: 'cycle', dir: 1 }), EMPTY_WORKSPACE);
  });

  it('jump goes to a tab by index and ignores out-of-range', () => {
    const s = openAll(['a', 'b', 'c']);
    assert.equal(reduce(s, { type: 'jump', index: 0 }).activeId, 'tool:a');
    assert.equal(reduce(s, { type: 'jump', index: 7 }), s);
    assert.equal(reduce(s, { type: 'jump', index: -1 }), s);
  });

  it('the Recipes tab behaves like any other tab', () => {
    const s = reduce(open(EMPTY_WORKSPACE, 'a'), { type: 'open', tab: RECIPES_TAB });
    assert.deepEqual(ids(s), ['tool:a', 'recipes']);
    assert.equal(s.activeId, 'recipes');
  });
});

describe('Phase 13 — Task 1: persistence', () => {
  it('round-trips tabs and the active tab', () => {
    let s = reduce(openAll(['a', 'b']), { type: 'open', tab: RECIPES_TAB });
    s = reduce(s, { type: 'activate', id: 'tool:a' });
    assert.deepEqual(restoreWorkspace(serializeWorkspace(s), known), s);
  });

  it('falls back to an empty workspace for null, bad JSON and wrong shapes', () => {
    for (const raw of [null, '', '{bad', '[]', '"x"', '123', 'null', '{"tabs":"no"}']) {
      assert.deepEqual(restoreWorkspace(raw, known), EMPTY_WORKSPACE, `raw=${raw}`);
    }
  });

  it('drops unknown slugs and malformed tabs', () => {
    const raw = JSON.stringify({
      tabs: [
        { id: 'tool:a', kind: 'tool', slug: 'a' },
        { id: 'tool:gone', kind: 'tool', slug: 'gone' },
        { id: 'tool:x', kind: 'tool' },
        { id: 7, kind: 'tool', slug: 'x' },
        { id: 'weird', kind: 'weird' },
        null,
        { id: 'recipes', kind: 'recipes' }
      ],
      activeId: 'tool:a'
    });
    const s = restoreWorkspace(raw, (slug) => slug === 'a');
    assert.deepEqual(ids(s), ['tool:a', 'recipes']);
    assert.equal(s.activeId, 'tool:a');
  });

  it('removes duplicate ids and caps at 8 tabs', () => {
    const tabs = Array.from({ length: 12 }, (_, i) => toolTab(`t${i}`)).concat([toolTab('t0'), toolTab('t3')]);
    const s = restoreWorkspace(JSON.stringify({ tabs, activeId: 'tool:t1' }), known);
    assert.equal(s.tabs.length, 8);
    assert.equal(new Set(ids(s)).size, 8);
    assert.equal(s.activeId, 'tool:t1');
  });

  it('an activeId that points at nothing falls back to the last tab, or null', () => {
    const withTabs = restoreWorkspace(JSON.stringify({ tabs: [toolTab('a'), toolTab('b')], activeId: 'tool:zzz' }), known);
    assert.equal(withTabs.activeId, 'tool:b');
    const none = restoreWorkspace(JSON.stringify({ tabs: [], activeId: 'tool:zzz' }), known);
    assert.equal(none.activeId, null);
  });

  it('serialize writes only tab ids/kinds/slugs and the active id (no results or files)', () => {
    const parsed = JSON.parse(serializeWorkspace(openAll(['a'])));
    assert.deepEqual(Object.keys(parsed).sort(), ['activeId', 'tabs']);
    assert.deepEqual(Object.keys(parsed.tabs[0]).sort(), ['id', 'kind', 'slug']);
  });
});

describe('Phase 13 — Task 2: ToolInputPane', () => {
  it('ToolInputPane exports the pane and the action label helper', () => {
    const pane = read('apps/web/components/tool/ToolInputPane.tsx');
    assert.match(pane, /export function ToolInputPane/);
    assert.match(pane, /export function getActionButtonLabel/);
    assert.match(pane, /AutoGeneratedToolForm/);
    assert.match(pane, /InteractiveToolInputs/);
  });

  it('ToolRunner composes ToolInputPane instead of inlining the form', () => {
    const runner = read('apps/web/components/ToolRunner.tsx');
    assert.match(runner, /<ToolInputPane\b/);
    assert.ok(!runner.includes('<AutoGeneratedToolForm'), 'form must live in ToolInputPane');
    assert.ok(!runner.includes('<InteractiveToolInputs'), 'form must live in ToolInputPane');
    assert.match(runner, /getActionButtonLabel/);
  });
});

describe('Phase 13 — Task 3: Studio shell skeleton', () => {
  const has = (src, s, msg) => assert.ok(src.includes(s), msg || `expected to find: ${s}`);

  it('all shell files exist', () => {
    for (const f of ['StudioShell', 'TabStrip', 'StudioToolPanel', 'RecipesPanel', 'StudioApp']) {
      assert.ok(exists(`apps/web/components/studio/${f}.tsx`), `${f}.tsx missing`);
    }
  });

  it('StudioShell wires the reducer, persistence and accessible hidden panels', () => {
    const shell = read('apps/web/components/studio/StudioShell.tsx') + read('apps/web/hooks/useStudioWorkspace.ts'); // state moved to useStudioWorkspace in step D
    for (const s of ['workspaceReducer', 'restoreWorkspace', 'serializeWorkspace', 'STUDIO_STORAGE_KEY',
      'role="tabpanel"', 'aria-labelledby', 'hidden={', '<Navbar onSelectTool=', 'banao:open-palette']) {
      has(shell, s);
    }
  });

  it('StudioShell never shows a blank screen: it has an empty state with a next action', () => {
    has(read('apps/web/components/studio/StudioShell.tsx'), 'tabs.length === 0');
    has(read('apps/web/components/studio/StudioEmptyState.tsx'), 'Open Recipes');
  });

  it('StudioToolPanel gives only the active tab the Ctrl+Enter shortcut', () => {
    // a live tool has no Run step, so it gets no shortcut at all (see phase 47)
    has(read('apps/web/components/studio/StudioToolPanel.tsx'), 'useToolSession(tool, { shortcut: active && !live })');
  });

  it('TabStrip is a real tablist with keyboard navigation and labelled close buttons', () => {
    const tabs = read('apps/web/components/studio/TabStrip.tsx');
    for (const s of ['role="tablist"', 'role="tab"', 'aria-selected', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'aria-label={`Close ']) {
      has(tabs, s);
    }
  });

  it('Navbar forwards onSelectTool to the palette and can be opened by event', () => {
    const nav = read('apps/web/components/Navbar.tsx');
    has(nav, 'onSelectTool');
    has(nav, 'banao:open-palette');
  });

  it('the /studio page renders StudioApp and keeps its metadata', () => {
    const page = read('apps/web/app/studio/page.tsx');
    has(page, '<StudioApp');
    has(page, 'export const metadata');
    assert.ok(!page.includes('PlaybookStudio'), 'page must not import PlaybookStudio directly');
  });

  it('StudioApp shows the mobile Studio on phones and the desktop Studio otherwise (step D replaced the old mobile shell)', () => {
    const app = read('apps/web/components/studio/StudioApp.tsx');
    for (const s of ['MobileStudio', 'StudioShell', 'Suspense', 'shouldUseMobileShell']) has(app, s);
  });

  it('RecipesPanel hosts the existing playbooks', () => {
    has(read('apps/web/components/studio/RecipesPanel.tsx'), 'PlaybookStudio');
  });
});

describe('Phase 13 — Task 4: Rail', () => {
  const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);

  it('Rail offers search, pinned, recent and category accordions with real state attributes', () => {
    const rail = read('apps/web/components/studio/Rail.tsx') + read('apps/web/hooks/useToolLibrary.ts');
    for (const s of ['export function Rail', 'searchToolsSmart', 'ACTIVE_USER_CATEGORIES', 'getToolsByUserCategory',
      'banao_favourites_v1', 'banao_recents_v1', 'aria-expanded', 'aria-current', 'No tool matches', 'Pinned', 'Recent']) {
      has(rail, s);
    }
  });

  it('Rail refreshes when favourites or recents change', () => {
    const rail = read('apps/web/components/studio/Rail.tsx') + read('apps/web/hooks/useToolLibrary.ts');
    has(rail, 'banao-favourites-changed');
    has(rail, 'banao-recents-changed');
    has(read('apps/web/app/tool/[slug]/FavouriteButton.tsx'), 'banao-favourites-changed');
    has(read('apps/web/hooks/useToolSession.ts'), 'banao-recents-changed');
  });

  it('StudioShell renders the Rail and passes the active tool', () => {
    const shell = read('apps/web/components/studio/StudioShell.tsx');
    has(shell, '<Rail');
    has(shell, 'activeSlug=');
  });
});

describe('Phase 13 — Task 5: cutover to /studio', () => {
  const walk = (dir) =>
    fs.readdirSync(path.resolve(rootDir, dir), { withFileTypes: true }).flatMap((e) => {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) return e.name === 'node_modules' || e.name === '.next' ? [] : walk(rel);
      return /[.](ts|tsx)$/.test(e.name) ? [rel] : [];
    });

  it('nothing links to /dashboard any more', () => {
    for (const file of [...walk('apps/web/app'), ...walk('apps/web/components')]) {
      const src = read(file);
      assert.ok(!src.includes('href="/dashboard"'), `${file} still links to /dashboard`);
    }
  });

  it('the nav has Studio and no separate Workspace link', () => {
    const nav = read('apps/web/components/Navbar.tsx');
    assert.ok(!nav.includes("label: 'Workspace'"), 'Workspace link should be gone');
    assert.ok(nav.includes("label: 'Studio'"));
  });

  it('/dashboard permanently redirects to /studio', () => {
    const cfg = read('apps/web/next.config.js');
    const i = cfg.indexOf("source: '/dashboard'");
    assert.ok(i > -1, 'redirect source missing');
    const block = cfg.slice(i, i + 160);
    assert.ok(block.includes("destination: '/studio'"));
    assert.ok(block.includes('permanent: true'));
  });

  it('the sitemap lists /studio and not /dashboard', () => {
    const map = read('apps/web/app/sitemap.ts');
    assert.ok(map.includes('/studio'));
    assert.ok(!map.includes('/dashboard'));
  });

  it('the replaced desktop surfaces are deleted', () => {
    assert.ok(!exists('apps/web/app/dashboard/page.tsx'), 'dashboard page should be deleted');
    assert.ok(!exists('apps/web/components/surfaces/desktop/DesktopWorkstation.tsx'), 'DesktopWorkstation should be deleted');
  });

  it('the dev banner never blocks clicks', () => {
    assert.ok(read('apps/web/components/DevAuthBanner.tsx').includes('pointer-events-none'));
  });
});

describe('Phase 13 — Review fixes: keyboard shortcut rules (real behavior)', async () => {
  const keys = await import(pathToFileURL(path.resolve(rootDir, 'apps/web/lib/studio/shortcuts.ts')).href).catch(() => ({}));
  const { studioShortcut, isEditableElement } = keys;
  const ev = (over = {}) => ({ altKey: true, ctrlKey: false, metaKey: false, repeat: false, isComposing: false, code: 'Digit1', ...over });
  const free = { editable: false, dialogOpen: false };

  it('Alt+1..8 jump to a tab and Alt+W closes the active one', () => {
    assert.deepEqual(studioShortcut(ev({ code: 'Digit1' }), free), { type: 'jump', index: 0 });
    assert.deepEqual(studioShortcut(ev({ code: 'Digit8' }), free), { type: 'jump', index: 7 });
    assert.deepEqual(studioShortcut(ev({ code: 'KeyW' }), free), { type: 'close' });
  });

  it('other keys do nothing', () => {
    for (const code of ['Digit0', 'Digit9', 'KeyQ', 'Enter']) assert.equal(studioShortcut(ev({ code }), free), null, code);
  });

  it('never fires without Alt, or with Ctrl/Cmd (AltGr, browser shortcuts)', () => {
    assert.equal(studioShortcut(ev({ altKey: false }), free), null);
    assert.equal(studioShortcut(ev({ ctrlKey: true }), free), null);
    assert.equal(studioShortcut(ev({ metaKey: true }), free), null);
  });

  it('never steals typing: ignored in editable fields, while composing, on key repeat, or with a dialog open', () => {
    assert.equal(studioShortcut(ev(), { editable: true, dialogOpen: false }), null);
    assert.equal(studioShortcut(ev({ isComposing: true }), free), null);
    assert.equal(studioShortcut(ev({ repeat: true }), free), null);
    assert.equal(studioShortcut(ev(), { editable: false, dialogOpen: true }), null);
  });

  it('isEditableElement recognises inputs, textareas, selects and contenteditable', () => {
    assert.equal(isEditableElement({ tagName: 'INPUT' }), true);
    assert.equal(isEditableElement({ tagName: 'TEXTAREA' }), true);
    assert.equal(isEditableElement({ tagName: 'SELECT' }), true);
    assert.equal(isEditableElement({ tagName: 'DIV', isContentEditable: true }), true);
    assert.equal(isEditableElement({ tagName: 'DIV' }), false);
    assert.equal(isEditableElement({ tagName: 'BUTTON' }), false);
    assert.equal(isEditableElement(null), false);
  });
});

describe('Phase 13 — Review fixes: wiring', () => {
  const has = (src, s, msg) => assert.ok(src.includes(s), msg || `expected to find: ${s}`);

  it('crossing 768px never swaps a desktop Studio for the mobile shell (would wipe open tabs)', () => {
    // The shell is chosen once at mount (prev ?? ...) and there is no resize listener, so resizing or rotating can never swap it.
    const app = read('apps/web/components/studio/StudioApp.tsx');
    has(app, 'prev ??');
    assert.ok(!app.includes("addEventListener('resize'"), 'no resize listener');
  });

  it('hidden panels do not react to global keyboard/animation: viewers honour PanelActive', () => {
    const ctx = read('apps/web/components/studio/PanelActive.tsx');
    has(ctx, 'PanelActiveContext');
    has(ctx, 'usePanelActive');
    const viewers = read('apps/web/components/surfaces/LiveHardwareViewers.tsx');
    assert.ok((viewers.match(/usePanelActive\(\)/g) || []).length >= 3, '2048, keyboard tester and refresh-rate viewers must check it');
    has(read('apps/web/components/studio/StudioShell.tsx'), 'PanelActiveContext.Provider');
  });

  it('StudioShell uses the shared shortcut rules, stable tool objects and tidy URL/focus handling', () => {
    const shell = read('apps/web/components/studio/StudioShell.tsx') + read('apps/web/hooks/useStudioWorkspace.ts') + read('apps/web/lib/studio/registry.ts');
    for (const s of ['studioShortcut(', 'isEditableElement(', 'toolCache', 'history.replaceState', 'aria-selected="true"']) has(shell, s);
  });

  it('TabStrip: close buttons are not extra tab stops, Delete closes, middle-click does not autoscroll, active tab scrolls into view', () => {
    const tabs = read('apps/web/components/studio/TabStrip.tsx');
    for (const s of ['tabIndex={-1}', "'Delete'", 'scrollIntoView', 'onMouseDown']) has(tabs, s);
  });

  it('a ?category= deep link opens the rail expanded so the category is visible', () => {
    has(read('apps/web/components/studio/Rail.tsx'), 'if (initialCategory) return false');
  });

  it('the pre-hydration screen carries crawlable Studio copy, not just a spinner', () => {
    const app = read('apps/web/components/studio/StudioApp.tsx');
    has(app, '<h1');
    has(app, 'Buzz Studio');
  });

  it('the tool panel shows the privacy line once', () => {
    assert.ok(!read('apps/web/components/studio/StudioToolPanel.tsx').includes('Runs on your device'));
  });

  it('no script still probes the deleted /dashboard route', () => {
    const f = 'scripts/check-dashboard-chunks.mjs';
    assert.ok(!exists(f) || !read(f).includes('/dashboard'));
  });
});

describe('Phase 13 — Service worker never reloads a first-time visitor', () => {
  it('reloads on controllerchange only when a controller already existed (a real update)', () => {
    const src = read('apps/web/components/ServiceWorkerUpdateBanner.tsx');
    const handler = src.slice(src.indexOf("addEventListener('controllerchange'"));
    assert.ok(src.includes('hadController'), 'must remember whether a worker already controlled the page');
    const guard = handler.indexOf('hadController');
    const reload = handler.indexOf('window.location.reload()');
    assert.ok(guard > -1 && reload > -1 && guard < reload, 'hadController check must precede the reload');
  });
});
