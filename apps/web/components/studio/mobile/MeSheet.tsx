'use client';

import React from 'react';
import Link from 'next/link';
import { LogOut, LogIn, Home, ShieldCheck, FileText } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { devAuthBypass } from '@/lib/env';
import { useTheme } from '@/hooks/useTheme';
import type { ThemePreference } from '@/lib/theme';

interface MeSheetProps {
  open: boolean;
  onClose: () => void;
}

const rowClass =
  'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-bold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

/** Account, appearance and the site's other pages. */
export function MeSheet({ open, onClose }: MeSheetProps) {
  const { user, signOut, openAuthModal } = useAuth();
  const { pref, setPref } = useTheme();

  const heading = (text: string) => (
    <h3 className="px-1 pb-2 pt-4 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{text}</h3>
  );

  return (
    <BottomSheet open={open} onClose={onClose} title="Me" initialFocus="none">
      <section aria-label="Account">
        {heading('Account')}
        {user ? (
          <div className="rounded-xl border-2 border-border-strong bg-canvas p-3.5">
            <p className="truncate text-[15px] font-extrabold text-text-primary">{user.displayName}</p>
            {user.email && <p className="truncate text-[13px] font-semibold text-text-muted">{user.email}</p>}
            <button
              type="button"
              onClick={() => {
                onClose();
                void signOut();
              }}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-surface text-[14px] font-extrabold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent dark:border-black"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-border-strong bg-canvas p-3.5">
            <p className="text-[14px] font-semibold leading-snug text-text-secondary">
              Every tool is free. A free account is all it takes to run them.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal();
              }}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-accent text-[14px] font-extrabold text-white shadow-toon-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign in
            </button>
            {devAuthBypass && (
              <p className="mt-2 text-[12px] font-semibold text-text-muted">Dev mode: sign-in is not configured, so tools run without login.</p>
            )}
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
              Home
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
    </BottomSheet>
  );
}
