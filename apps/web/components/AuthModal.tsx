'use client';

import React, { useState } from 'react';
import { X, Mail, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Globe } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BanaoBuzzLogo } from './BanaoBuzzLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { signInWithOtp, signInWithGoogle, signInWithDemo, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError(null);
    setMessage(null);

    const res = await signInWithOtp(email);
    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      // Exactly as required: say "Check your email for a sign-in link" and do not mark user signed in
      setMessage(res.message || 'Check your email for a sign-in link');
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);

    const res = await signInWithGoogle();
    setLoading(false);

    if (res.error) {
      setError(res.error);
    }
  };

  const handleGuestContinue = () => {
    signInWithDemo();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-2xl shadow-xl p-6 sm:p-7 relative text-text-primary">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-text-muted hover:text-text-primary rounded-lg hover:bg-canvas transition-colors"
          aria-label="Close authentication modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4">
          <BanaoBuzzLogo size="sm" showText={true} />
        </div>

        <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1.5">
          Sign In to Banao Buzz
        </h2>
        <p className="text-xs text-text-secondary leading-relaxed mb-5">
          Signing in is optional. All utilities run directly on your device without an account. Sign in only if you want to sync your favourites across devices.
        </p>

        {!isConfigured ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs space-y-3 mb-4">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">Sign-in unavailable in this deployment; using local storage.</strong>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5 leading-relaxed">
                  Authentication services are not configured on this installation. You can use 100% of the tools freely as a guest with local favourites and recents.
                </p>
              </div>
            </div>
            <button
              onClick={handleGuestContinue}
              className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors"
            >
              Continue as Guest
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-canvas hover:bg-surface border border-border-subtle hover:border-border-strong text-text-primary text-xs font-semibold flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-border-subtle"></div>
              <span className="flex-shrink mx-3 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                Or with Email Magic Link
              </span>
              <div className="flex-grow border-t border-border-subtle"></div>
            </div>

            {/* Email OTP / Magic Link Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="auth-email-input" className="block text-xs font-semibold text-text-primary mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
                  <input
                    id="auth-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full pl-9 pr-3 py-2 bg-canvas border border-border-subtle rounded-xl text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {message && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Check your email for a sign-in link</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 pl-5 leading-normal">
                    We sent a secure, password-free login link to <strong>{email}</strong>. Click the link in your email to sign in.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Sending link...' : 'Send Magic Link'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Guest fallback button */}
            <div className="pt-2 border-t border-border-subtle text-center">
              <button
                type="button"
                onClick={handleGuestContinue}
                className="text-xs text-text-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                No account needed &mdash; Continue as Guest
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Runs 100% on Your Device
          </span>
          <span>Zero Server Uploads</span>
        </div>
      </div>
    </div>
  );
}
