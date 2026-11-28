/**
 * Phase 18: the phone Studio behaves like a phone: Home screen of apps, apps full screen, Recents, Back / Home /
 * Recents buttons, and a Control panel. The navigation rules are pure and tested for real here; the screens
 * themselves are exercised in the browser (tests/studio-mobile.spec.ts).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const N = jiti(path.resolve(rootDir, 'apps/web/lib/studio/phoneNav.ts'));
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);
const lacks = (src, s) => assert.ok(!src.includes(s), `must not contain: ${s}`);

const step = (state, ...actions) => actions.reduce((s, type) => N.phoneNavReducer(s, { type }), state);

describe('Phase 18 — Home, Back and Recents behave like a phone', () => {
  it('starts on Home', () => {
    assert.equal(N.PHONE_START.screen, 'home');
  });

  it('opening an app shows it; Back returns Home (the app stays open)', () => {
    assert.equal(step(N.PHONE_START, 'app').screen, 'app');
    assert.equal(step(N.PHONE_START, 'app', 'back').screen, 'home');
  });

  it('Back on Home does nothing', () => {
    assert.deepEqual(step(N.PHONE_START, 'back'), N.PHONE_START);
    assert.equal(N.canGoBack(N.PHONE_START), false);
    assert.equal(N.canGoBack(step(N.PHONE_START, 'app')), true);
  });

  it('Home always goes Home, from anywhere', () => {
    for (const via of ['app', 'recents', 'tray', 'settings']) {
      assert.equal(step(N.PHONE_START, via, 'home').screen, 'home', via);
    }
    assert.equal(step(N.PHONE_START, 'app', 'recents', 'tray', 'home').screen, 'home');
  });

  it('Recents opens over where you were, and pressing it again goes back there', () => {
    const inApp = step(N.PHONE_START, 'app');
    assert.equal(step(inApp, 'recents').screen, 'recents');
    assert.equal(step(inApp, 'recents', 'recents').screen, 'app');
    assert.equal(step(N.PHONE_START, 'recents', 'recents').screen, 'home');
  });

  it('Back from Recents returns to where you were', () => {
    assert.equal(step(N.PHONE_START, 'app', 'recents', 'back').screen, 'app');
    assert.equal(step(N.PHONE_START, 'recents', 'back').screen, 'home');
  });

  it('system screens (Tray, Settings) open from anywhere and Back returns to where you came from', () => {
    assert.equal(step(N.PHONE_START, 'tray').screen, 'tray');
    assert.equal(step(N.PHONE_START, 'tray', 'back').screen, 'home');
    assert.equal(step(N.PHONE_START, 'app', 'tray', 'back').screen, 'app');
    // Tray -> Settings -> Back lands on Tray's own origin, not in a loop
    assert.equal(step(N.PHONE_START, 'app', 'tray', 'settings', 'back').screen, 'app');
  });

  it('opening the screen you are already on keeps Back working', () => {
    assert.equal(step(N.PHONE_START, 'tray', 'tray', 'back').screen, 'home');
  });

  it('when the last app closes while viewing an app, you land on Home', () => {
    const inApp = step(N.PHONE_START, 'app');
    assert.equal(N.phoneNavReducer(inApp, { type: 'tabsEmptied' }).screen, 'home');
    assert.equal(N.phoneNavReducer(step(N.PHONE_START, 'recents'), { type: 'tabsEmptied' }).screen, 'recents');
  });
});

describe('Phase 18 — Recents card gestures', () => {
  it('swiping a card up far enough, or fast enough, closes it; a small slow drag springs back', () => {
    assert.equal(N.shouldDismissRecent(-140, 0), true);
    assert.equal(N.shouldDismissRecent(-60, -900), true);
    assert.equal(N.shouldDismissRecent(-60, -100), false);
    assert.equal(N.shouldDismissRecent(0, 0), false);
    assert.equal(N.shouldDismissRecent(150, 900), false, 'dragging down never closes');
  });
});

describe('Phase 18 — what a Recents card says about its app', () => {
  it('shows the result headline, trimmed, or "Result ready", or nothing before a run', () => {
    assert.equal(N.recentStatus({ headline: '15% of 200 is 30' }), '15% of 200 is 30');
    assert.equal(N.recentStatus({ headline: 'x'.repeat(100) }).length, 60);
    assert.equal(N.recentStatus({ headline: 'x'.repeat(100) }).endsWith('…'), true);
    assert.equal(N.recentStatus({}), 'Result ready');
    assert.equal(N.recentStatus('plain'), 'Result ready');
    assert.equal(N.recentStatus(null), null);
  });
});

describe('Phase 18 — the phone shell is wired like a phone', () => {
  const dir = 'apps/web/components/studio/mobile';

  it('every piece exists', () => {
    for (const f of ['MobileStudio', 'MobileToolPanel', 'HomeScreen', 'AppIcon', 'FolderSheet', 'RecentsScreen', 'ControlPanel', 'NavBar', 'TrayScreen', 'SettingsScreen', 'PhoneRuntime', 'ToolsSheet', 'SendSheet']) {
      assert.ok(fs.existsSync(path.resolve(rootDir, `${dir}/${f}.tsx`)), `${f}.tsx missing`);
    }
    for (const f of ['SwitcherButton', 'SwitcherSheet', 'TraySheet', 'MeSheet']) {
      assert.ok(!fs.existsSync(path.resolve(rootDir, `${dir}/${f}.tsx`)), `${f}.tsx should be gone`);
    }
  });

  it('the navigation bar has Back, Home and Recents as labelled thumb-sized buttons', () => {
    const src = read(`${dir}/NavBar.tsx`);
    for (const s of ['aria-label="Back"', 'aria-label="Home"', 'Recent apps', 'h-12', 'env(safe-area-inset-bottom)', 'disabled={!canGoBack}']) has(src, s);
  });

  it('the shell owns the screens, keeps every app mounted (so work is never lost) and inerts what is behind an overlay', () => {
    const src = read(`${dir}/MobileStudio.tsx`);
    for (const s of ['phoneNavReducer', '<HomeScreen', '<RecentsScreen', '<ControlPanel', '<NavBar', '<TrayScreen', '<SettingsScreen', '<ToolsSheet', 'h-[100dvh]', 'inert=', 'hidden=']) has(src, s);
    lacks(src, 'SwitcherSheet');
    lacks(src, 'MobileNav');
  });

  it('Home shows apps as icons, groups the rest in category folders and has a dock', () => {
    const home = read(`${dir}/HomeScreen.tsx`);
    for (const s of ['AppIcon', 'Pinned', 'Recent', 'ACTIVE_USER_CATEGORIES', 'dock', 'Search']) has(home, s);
    has(read(`${dir}/FolderSheet.tsx`), 'AppIcon');
    has(read(`${dir}/AppIcon.tsx`), 'getToolGlyph');
  });

  it('Recents is a swipeable stack of cards: tap to open, swipe up to close, Close all', () => {
    const src = read(`${dir}/RecentsScreen.tsx`);
    for (const s of ['drag="y"', 'shouldDismissRecent', 'Close all', 'statuses', 'snap-x', 'AnimatePresence']) has(src, s);
  });

  it('the Control panel pulls down with quick tiles: dark mode, Tray, Recipes, Search, Settings, Close all', () => {
    const src = read(`${dir}/ControlPanel.tsx`);
    for (const s of ['role="dialog"', 'Dark mode', 'aria-pressed', 'Tray', 'Recipes', 'Settings', 'Close all apps', 'useTheme']) has(src, s);
  });

  it('a tool\'s own Back (Result to Inputs) is handled before the phone-level Back', () => {
    const rt = read(`${dir}/PhoneRuntime.tsx`);
    for (const s of ['registerBack', 'setStatus', 'PhoneRuntimeContext']) has(rt, s);
    const panel = read(`${dir}/MobileToolPanel.tsx`);
    // Recents gets a preview of the result (headline, settings, text or picture), see phase 47
    for (const s of ['registerBack', 'setStatus', 'recentPreview']) has(panel, s);
    lacks(panel, 'SwitcherButton');
  });
});
