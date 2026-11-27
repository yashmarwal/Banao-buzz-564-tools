/**
 * How the phone Studio navigates, like a phone. Pure and import-free so it is unit-tested directly.
 *
 *  - Home:     the screen of app icons.
 *  - app:      the open tool, full screen.
 *  - recents:  the stack of open apps.
 *  - tray / settings: the built-in apps.
 *
 * Opening an app never closes the others: they stay open (and keep your work) until you swipe them away in Recents.
 */

export type PhoneScreen = 'home' | 'app' | 'recents' | 'tray' | 'settings';

export interface PhoneNav {
  screen: PhoneScreen;
  /** Where Back (from Recents, Tray or Settings) goes. */
  from: PhoneScreen;
}

export const PHONE_START: PhoneNav = { screen: 'home', from: 'home' };

export type PhoneNavAction =
  | { type: 'home' }
  | { type: 'app' }
  | { type: 'recents' }
  | { type: 'tray' }
  | { type: 'settings' }
  | { type: 'back' }
  /** Browser back or forward: show the screen that was saved in that history step. */
  | { type: 'restore'; nav: PhoneNav }
  /** The last open app was closed. */
  | { type: 'tabsEmptied' };

const isOverlayScreen = (s: PhoneScreen) => s === 'recents' || s === 'tray' || s === 'settings';

export function phoneNavReducer(state: PhoneNav, action: PhoneNavAction): PhoneNav {
  switch (action.type) {
    case 'home':
      return PHONE_START;
    case 'app':
      return { screen: 'app', from: 'home' };
    case 'recents':
      // pressing Recents again returns to where you were
      if (state.screen === 'recents') return { screen: state.from === 'recents' ? 'home' : state.from, from: 'home' };
      return { screen: 'recents', from: state.screen };
    case 'tray':
    case 'settings':
      if (state.screen === action.type) return state;
      // Tray -> Settings should still return to where Tray was opened from, not bounce between the two
      return { screen: action.type, from: isOverlayScreen(state.screen) ? state.from : state.screen };
    case 'back':
      if (state.screen === 'home') return state;
      if (state.screen === 'app') return PHONE_START;
      return { screen: isOverlayScreen(state.from) ? 'home' : state.from, from: 'home' };
    case 'restore':
      return action.nav;
    case 'tabsEmptied':
      return state.screen === 'app' ? PHONE_START : state;
  }
}

/** The same screen, ignoring how it was reached. */
export const sameNav = (a: PhoneNav | null | undefined, b: PhoneNav): boolean => !!a && a.screen === b.screen && a.from === b.from;

/** Is there anywhere for Back to go? (On Home there is not.) */
export const canGoBack = (state: PhoneNav): boolean => state.screen !== 'home';

/** Swipe up far enough, or fast enough, to close a Recents card. Dragging down never closes. */
export function shouldDismissRecent(offsetY: number, velocityY: number): boolean {
  if (offsetY >= 0 && velocityY >= 0) return false;
  return offsetY <= -110 || velocityY <= -600;
}

const STATUS_MAX = 60;

/** What a Recents card says about its app: the result so far, or nothing if it has not been run. */
export function recentStatus(output: unknown): string | null {
  if (output === null || output === undefined) return null;
  const headline = typeof output === 'object' ? (output as { headline?: unknown }).headline : undefined;
  if (typeof headline === 'string' && headline.trim()) {
    const text = headline.replace(/\s+/g, ' ').trim();
    return text.length > STATUS_MAX ? `${text.slice(0, STATUS_MAX - 1)}…` : text;
  }
  return 'Result ready';
}
