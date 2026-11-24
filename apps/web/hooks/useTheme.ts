'use client';

import { useCallback, useEffect, useState } from 'react';
import { THEME_STORAGE_KEY, parseTheme, resolveTheme, type ThemePreference } from '@/lib/theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';
// matches the --canvas token in each theme, so the phone's browser bar blends in
const THEME_COLOR = { light: '#FFF6E8', dark: '#12101C' } as const;

function readStored(): ThemePreference {
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light'; // server render, or storage blocked
  }
}

/** The person's theme choice. Saved, applied to <html>, and kept in sync across every place that shows it. */
export function useTheme() {
  const [pref, setPrefState] = useState<ThemePreference>(readStored);
  // Start from the real OS setting: starting at false would strip the dark class the pre-paint script set (a flash).
  const [systemDark, setSystemDark] = useState(() => typeof window !== 'undefined' && window.matchMedia(DARK_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(DARK_QUERY);
    setSystemDark(mq.matches);
    const onSystem = () => setSystemDark(mq.matches);
    const onChosenElsewhere = () => setPrefState(readStored());
    mq.addEventListener('change', onSystem);
    window.addEventListener('banao-theme-changed', onChosenElsewhere);
    return () => {
      mq.removeEventListener('change', onSystem);
      window.removeEventListener('banao-theme-changed', onChosenElsewhere);
    };
  }, []);

  const resolved = resolveTheme(pref, systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);
  }, [resolved]);

  const setPref = useCallback((next: ThemePreference) => {
    setPrefState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // storage blocked: the choice lasts until reload
    }
    window.dispatchEvent(new Event('banao-theme-changed'));
  }, []);

  return { pref, setPref, resolved };
}
