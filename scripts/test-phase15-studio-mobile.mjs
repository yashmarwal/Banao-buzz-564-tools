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
