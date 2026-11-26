'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { X, Mail, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { devAuthBypass } from '@/lib/env';
import { BanaoBuzzLogo } from './BanaoBuzzLogo';
import { useDelayedUnmount } from '@/hooks/useDelayedUnmount';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Sign-in is by Google only: there are no passwords and no separate "create account" step (the first time someone signs in
 * with Google, their account is made). The one exception is a backend running on this computer (`pnpm dev:cloud`), where
 * Google cannot be reached, so a clearly labelled test sign-in by email is offered there and nowhere else.
 */
export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { signInWithGoogle, isConfigured, isLocalBackend, signInForLocalTesting } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const { mounted, closing } = useDelayedUnmount(isOpen);

  // A modal must take focus in, keep it in, close on Escape and give focus back, or keyboard and
  // screen-reader users are left typing into the page behind it.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel)?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea') ?? []
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panelRef.current?.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panelRef.current?.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      if (opener && document.contains(opener)) opener.focus();
    };
    // onClose is a fresh function each render; the modal's own lifetime is what matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Every time the dialog opens it starts clean, with no old error showing.
  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setEmail('');
  }, [isOpen]);

  if (!mounted) return null;

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    const res = await signInWithGoogle();
    if (res.error) setError(res.error);
    setBusy(false); // on success the browser is already leaving for Google
  };

  const handleLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signInForLocalTesting(email);
    if (res.error) setError(res.error);
    else onClose();
    setBusy(false);
  };


  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm ${closing ? 'backdrop-out' : 'backdrop-in'}`}
      inert={closing}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div ref={panelRef} tabIndex={-1} className={`toon relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-surface p-6 text-text-primary focus:outline-none sm:p-7 ${closing ? 'modal-out' : 'modal-in'}`}>
        <button
          onClick={onClose}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-canvas hover:text-text-primary"
          aria-label="Close sign-in"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4">
          <BanaoBuzzLogo size="sm" showText={true} />
        </div>

        <h2 id="auth-modal-title" className="font-display text-2xl font-extrabold tracking-tight">Sign in to run tools</h2>
        <p className="mb-5 mt-1.5 text-[13px] font-semibold leading-relaxed text-text-secondary">
          Every tool is free. Sign in with your Google account: no payment, no watermark, no limits.
        </p>

        {!isConfigured && !devAuthBypass ? (
          <div className="toon-sm flex items-start gap-2.5 rounded-2xl bg-pop-sun p-4 text-pop-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="text-[12.5px] font-bold leading-snug">
              {"Sign-in isn't set up yet. Please try again soon."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              data-autofocus
              onClick={handleGoogle}
              disabled={busy}
              className="toon-sm toon-press flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-surface py-2.5 text-[14px] font-extrabold disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{busy ? 'Opening Google…' : 'Continue with Google'}</span>
            </button>

            {error && (
              <div role="alert" className="toon-sm flex items-start gap-2 rounded-xl bg-pop-coral p-3 text-[12.5px] font-bold text-pop-ink">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* What happens to your data when you press the button, said before you press it. */}
            <p className="text-[12px] font-semibold leading-relaxed text-text-secondary">
              Pressing the button takes you to Google. Google then sends us your <strong className="text-text-primary">name, email address and profile picture</strong>, which is all we receive. We never see your Google password. Your files and what you type stay on your device. By continuing you agree to our{' '}
              <Link href="/legal/terms" onClick={onClose} className="font-extrabold text-accent underline underline-offset-2">Terms</Link> and{' '}
              <Link href="/legal/privacy" onClick={onClose} className="font-extrabold text-accent underline underline-offset-2">Privacy Policy</Link>.
            </p>

            {isLocalBackend && (
              <form onSubmit={handleLocal} className="space-y-2 rounded-2xl border-2 border-dashed border-border-strong p-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted">This computer only: test sign-in</p>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-text-muted" />
                  <input
                    type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="any@example.test" aria-label="Test email address"
                    autoComplete="off" required
                    className="toon-input w-full rounded-xl py-2.5 pl-9 pr-3 text-[13px] font-semibold text-text-primary placeholder:text-text-muted"
                  />
                </div>
                <button type="submit" disabled={busy} className="min-h-11 w-full rounded-xl border-2 border-pop-ink bg-pop-sun text-[13px] font-extrabold text-pop-ink disabled:opacity-50 dark:border-black">Sign in for testing</button>
              </form>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t-2 border-dashed border-border-subtle pt-4 text-[11px] font-bold text-text-muted">
          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Your files stay on your device
          </span>
          <span>Free forever</span>
        </div>
      </div>
    </div>
  );
}

/** Mounted once in the root layout; shows the modal when any Run gate asks for sign-in. */
export function AuthModalHost() {
  const { authModalOpen, closeAuthModal } = useAuth();
  return <AuthModal isOpen={authModalOpen} onClose={closeAuthModal} />;
}
