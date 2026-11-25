'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

/** One-tap light/dark switch for the desktop nav. (The phone has the full choice in its Me sheet.) */
export function ThemeToggle() {
  const { resolved, setPref } = useTheme();
  // The server cannot know the saved theme; show the neutral state until mounted so hydration matches.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolved === 'dark';

  return (
    <button
      type="button"
      onClick={() => setPref(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={dark}
      title={dark ? 'Light theme' : 'Dark theme'}
      className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-pop-ink bg-surface text-text-primary shadow-toon-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
    >
      <span key={dark ? 'sun' : 'moon'} className="pop-in flex">
        {dark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
      </span>
    </button>
  );
}
