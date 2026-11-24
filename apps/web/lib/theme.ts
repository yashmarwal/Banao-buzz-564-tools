/**
 * Light / dark / system. Import-free so it is unit-tested directly with node:test.
 * Default is light: dark is something a person chooses, never something that happens to them.
 */

export type ThemePreference = 'light' | 'dark' | 'system';
export const THEME_STORAGE_KEY = 'banao_theme_v1';

export function parseTheme(raw: unknown): ThemePreference {
  return raw === 'dark' || raw === 'system' || raw === 'light' ? raw : 'light';
}

export function resolveTheme(pref: ThemePreference, systemPrefersDark: boolean): 'light' | 'dark' {
  return pref === 'system' ? (systemPrefersDark ? 'dark' : 'light') : pref;
}
