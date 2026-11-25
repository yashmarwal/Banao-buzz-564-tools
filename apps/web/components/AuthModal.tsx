'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Mail, Lock, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { devAuthBypass } from '@/lib/env';
import { BanaoBuzzLogo } from './BanaoBuzzLogo';
import { useDelayedUnmount } from '@/hooks/useDelayedUnmount';

type Mode = 'signin' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const {
    signUpWithPassword, signInWithPassword, signInWithGoogle, isConfigured,
    recoveryMode, resetPassword, updatePassword
  } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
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
      (panel?.querySelector<HTMLElement>('input, button[type="submit"]') ?? panel)?.focus();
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

  // Every time the dialog opens it starts on "Sign in" with nothing typed, not wherever it was left last time
  // (someone who signed out and comes back should not be shown the create-account form).
  useEffect(() => {
    if (!isOpen) return;
    setMode('signin');
    setError(null);
    setMessage(null);
    setPassword('');
    setNewPassword('');
  }, [isOpen]);

  if (!mounted) return null;

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);

    if (mode === 'signup') {
      const res = await signUpWithPassword(email, password);
      if (res.error) setError(res.error);
      else if (res.message) setMessage(res.message);
      else onClose(); // session started immediately (email confirmation off)
    } else {
      const res = await signInWithPassword(email, password);
      if (res.error) setError(res.error);
      else onClose();
    }
    setBusy(false);
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    const res = await signInWithGoogle();
    if (res.error) setError(res.error);
    setBusy(false);
  };

  const handleForgot = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await resetPassword(email);
    if (res.error) setError(res.error);
    else if (res.message) setMessage(res.message);
    setBusy(false);
  };

  const handleNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await updatePassword(newPassword);
    if (res.error) setError(res.error);
    else setNewPassword('');
    setBusy(false);
  };

  const isSignup = mode === 'signup';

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

        <h2 id="auth-modal-title" className="font-display text-2xl font-extrabold tracking-tight">
          {recoveryMode ? 'Choose a new password' : isSignup ? 'Create your free account' : 'Sign in to run tools'}
        </h2>
        <p className="mb-5 mt-1.5 text-[13px] font-semibold leading-relaxed text-text-secondary">
          Every tool is free. An account is all it takes: no payment, no watermark, no limits.
        </p>

        {recoveryMode ? (
          <form onSubmit={handleNewPassword} className="space-y-3">
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-text-muted" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (8+ characters)"
                aria-label="New password"
                autoComplete="new-password"
                minLength={8}
                required
                className="toon-input w-full rounded-xl py-2.5 pl-9 pr-3 text-[13px] font-semibold text-text-primary placeholder:text-text-muted"
              />
            </div>
            {error && (
              <div role="alert" className="toon-sm flex items-start gap-2 rounded-xl bg-pop-coral p-3 text-[12.5px] font-bold text-pop-ink">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="toon-sm toon-press flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-[13px] font-extrabold text-white disabled:opacity-50"
            >
              <span>{busy ? 'One moment…' : 'Save new password'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : !isConfigured && !devAuthBypass ? (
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
              onClick={handleGoogle}
              disabled={busy}
              className="toon-sm toon-press flex w-full items-center justify-center gap-2.5 rounded-xl bg-surface py-2.5 text-[13px] font-extrabold disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t-2 border-dashed border-border-subtle" />
              <span className="mx-3 text-[10px] font-extrabold uppercase tracking-wider text-text-muted">or use email</span>
              <div className="flex-grow border-t-2 border-dashed border-border-subtle" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email address"
                  autoComplete="email"
                  required
                  className="toon-input w-full rounded-xl py-2.5 pl-9 pr-3 text-[13px] font-semibold text-text-primary placeholder:text-text-muted"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-text-muted" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? 'Choose a password (8+ characters)' : 'Password'}
                  aria-label="Password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  minLength={8}
                  required
                  className="toon-input w-full rounded-xl py-2.5 pl-9 pr-3 text-[13px] font-semibold text-text-primary placeholder:text-text-muted"
                />
              </div>

              {error && (
                <div role="alert" className="toon-sm flex items-start gap-2 rounded-xl bg-pop-coral p-3 text-[12.5px] font-bold text-pop-ink">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {message && (
                <div role="status" className="toon-sm flex items-start gap-2 rounded-xl bg-pop-mint p-3 text-[12.5px] font-bold text-pop-ink">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="toon-sm toon-press flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-[13px] font-extrabold text-white disabled:opacity-50"
              >
                <span>{busy ? 'One moment…' : isSignup ? 'Create account' : 'Sign in'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {!isSignup && (
              <p className="text-center text-[12px] font-semibold">
                <button
                  type="button"
                  onClick={handleForgot}
                  disabled={busy}
                  className="font-extrabold text-text-secondary underline underline-offset-2 hover:text-text-primary disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </p>
            )}

            <p className="text-center text-[12.5px] font-semibold text-text-secondary">
              {isSignup ? 'Already have an account?' : 'New here?'}{' '}
              <button
                type="button"
                onClick={() => switchMode(isSignup ? 'signin' : 'signup')}
                className="font-extrabold text-accent underline underline-offset-2"
              >
                {isSignup ? 'Sign in' : 'Create account'}
              </button>
            </p>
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
