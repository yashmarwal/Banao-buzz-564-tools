'use client';

import React from 'react';
import Link from 'next/link';
import { FileText, Home, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { devAuthBypass } from '@/lib/env';
import { useTheme } from '@/hooks/useTheme';
import type { ThemePreference } from '@/lib/theme';
import { AppBar } from './AppBar';

const rowClass =
  'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-bold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

/** Settings as a built-in app: your account, light or dark, and the legal pages. */
export function SettingsScreen({ onOpenControl }: { onOpenControl: () => void }) {
  const { user, signOut, openAuthModal } = useAuth();
  const { pref, setPref } = useTheme();

  const heading = (text: string) => (
    <h2 className="px-1 pb-2 pt-5 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{text}</h2>
  );

  return (
    <div className="flex h-full flex-col">
      <AppBar kicker="Built-in app" title="Settings" onOpenControl={onOpenControl} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        <section aria-label="Account">
          {heading('Account')}
          {user ? (
            <div className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
              <p className="truncate text-[15px] font-extrabold text-text-primary">{user.displayName}</p>
              {user.email && <p className="truncate text-[13px] font-semibold text-text-muted">{user.email}</p>}
              <button
                type="button"
                onClick={() => void signOut()}
                className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-surface text-[14px] font-extrabold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent dark:border-black"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
              <p className="text-[14px] font-semibold leading-snug text-text-secondary">Every tool is free. A free account is all it takes to run them.</p>
              <button
                type="button"
                onClick={openAuthModal}
                className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-accent text-[14px] font-extrabold text-white shadow-toon-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in
              </button>
              {devAuthBypass && <p className="mt-2 text-[12px] font-semibold text-text-muted">Dev mode: sign-in is not configured, so tools run without login.</p>}
            </div>
          )}
        </section>

        <section aria-label="Appearance">
          {heading('Appearance')}
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((choice) => {
              const selected = pref === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPref(choice)}
                  className={`min-h-12 rounded-xl border-2 text-[14px] font-extrabold capitalize focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selected ? 'border-pop-ink bg-pop-sun text-pop-ink shadow-toon-sm dark:border-black' : 'border-border-strong bg-surface text-text-secondary active:bg-canvas'
                  }`}
                >
                  {choice === 'light' ? 'Light' : choice === 'dark' ? 'Dark' : 'System'}
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label="More">
          {heading('More')}
          <ul>
            <li>
              <Link href="/" className={rowClass}>
                <Home className="h-5 w-5 shrink-0" aria-hidden="true" />
                Website home
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className={rowClass}>
                <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className={rowClass}>
                <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
                Terms
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
