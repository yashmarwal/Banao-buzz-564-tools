'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, m } from 'framer-motion';
import { Home, Inbox, LogIn, LogOut, Moon, Search, Settings, Sun, Trash2, UserRound, Workflow } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { SPRING } from '@/lib/motion';

interface ControlPanelProps {
  open: boolean;
  onClose: () => void;
  openCount: number;
  trayCount: number;
  trayExpiring: number;
  onOpenTray: () => void;
  onOpenRecipes: () => void;
  onSearch: () => void;
  onOpenSettings: () => void;
  onCloseAll: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Quick settings, pulled down from the top like a phone's control centre: dark mode, the built-in apps, close
 * everything, and your account. Close it by swiping up, tapping outside, or Escape.
 */
export function ControlPanel({ open, onClose, openCount, trayCount, trayExpiring, onOpenTray, onOpenRecipes, onSearch, onOpenSettings, onCloseAll }: ControlPanelProps) {
  const { user, signOut, openAuthModal } = useAuth();
  const { resolved, setPref } = useTheme();
  const dark = resolved === 'dark';
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('button')?.focus());
    return () => {
      cancelAnimationFrame(frame);
      opener.current?.focus?.();
    };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const tile = (active = false) =>
    `flex min-h-[88px] flex-col items-start justify-between rounded-2xl border-2 p-3 text-left transition-colors active:scale-[0.97] disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
      active ? 'border-pop-ink bg-pop-sun text-pop-ink dark:border-black' : 'border-border-strong bg-canvas text-text-primary'
    }`;
  /** Pick a tile, close the panel, then do the thing. */
  const go = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
          <m.div
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <m.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Control panel"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={SPRING.soft}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.6, bottom: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.y < -60 || info.velocity.y < -500) onClose();
            }}
            className="absolute inset-x-0 top-0 rounded-b-3xl border-2 border-t-0 border-pop-ink bg-surface px-4 pb-3 shadow-toon dark:border-black"
            style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
          >
            <div className="flex items-center gap-3 pb-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-lilac font-display text-[17px] font-extrabold text-pop-ink dark:border-black" aria-hidden="true">
                {(user?.displayName || user?.email || 'G').charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-extrabold text-text-primary">{user ? user.displayName : 'Not signed in'}</p>
                <p className="truncate text-[12px] font-semibold text-text-muted">{user?.email ?? 'A free account runs every tool'}</p>
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={go(() => void signOut())}
                  aria-label="Sign out"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-border-strong text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={go(openAuthModal)}
                  className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-accent px-3.5 text-[13px] font-extrabold text-white dark:border-black"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign in
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button type="button" onClick={() => setPref(dark ? 'light' : 'dark')} aria-pressed={dark} className={tile(dark)}>
                {dark ? <Moon className="h-6 w-6" aria-hidden="true" /> : <Sun className="h-6 w-6" aria-hidden="true" />}
                <span>
                  <span className="block text-[13px] font-extrabold">Dark mode</span>
                  <span className="block text-[11px] font-semibold opacity-70">{dark ? 'On' : 'Off'}</span>
                </span>
              </button>
              <button type="button" onClick={go(onOpenTray)} className={tile(trayExpiring > 0)}>
                <Inbox className="h-6 w-6" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] font-extrabold">Tray</span>
                  <span className="block text-[11px] font-semibold opacity-70">
                    {trayExpiring > 0 ? 'Deleting soon' : `${trayCount} ${trayCount === 1 ? 'item' : 'items'}`}
                  </span>
                </span>
              </button>
              <button type="button" onClick={go(onOpenRecipes)} className={tile()}>
                <Workflow className="h-6 w-6" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] font-extrabold">Recipes</span>
                  <span className="block text-[11px] font-semibold opacity-70">Chain tools</span>
                </span>
              </button>
              <button type="button" onClick={go(onSearch)} className={tile()}>
                <Search className="h-6 w-6" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] font-extrabold">Search</span>
                  <span className="block text-[11px] font-semibold opacity-70">All tools</span>
                </span>
              </button>
              <button type="button" onClick={go(onOpenSettings)} className={tile()}>
                <Settings className="h-6 w-6" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] font-extrabold">Settings</span>
                  <span className="block text-[11px] font-semibold opacity-70">Theme, legal</span>
                </span>
              </button>
              <button type="button" onClick={go(onCloseAll)} disabled={openCount === 0} className={tile()}>
                <Trash2 className="h-6 w-6" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] font-extrabold">Close all apps</span>
                  <span className="block text-[11px] font-semibold opacity-70">{openCount} open</span>
                </span>
              </button>
            </div>

            {user && (
              <Link
                href="/account"
                onClick={onClose}
                className="mt-2.5 flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-border-strong bg-canvas px-4 text-left text-text-primary active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <UserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] font-extrabold">Your account</span>
                  <span className="block text-[11px] font-semibold opacity-70">See what we keep, or delete your account.</span>
                </span>
              </Link>
            )}
            <Link
              href="/"
              onClick={onClose}
              className="mt-2.5 flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-border-strong bg-canvas px-4 text-left text-text-primary active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Home className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block text-[13px] font-extrabold">Exit Studio</span>
                <span className="block text-[11px] font-semibold opacity-70">Back to the home page. Your open apps are kept.</span>
              </span>
            </Link>

            <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-border-strong" />
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
