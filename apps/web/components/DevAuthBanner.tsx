'use client';

import { useAuth } from '@/context/AuthContext';
import { devAuthBypass } from '@/lib/env';

/**
 * Local-dev only: tells you tools are running without login because Supabase isn't configured.
 * Small and click-through so it never covers or blocks the app underneath.
 */
export function DevAuthBanner() {
  const { isSignedIn } = useAuth();
  if (!devAuthBypass || isSignedIn) return null;
  return (
    <div
      role="status"
      className="banner-in pointer-events-none fixed hidden md:block bottom-1.5 left-1/2 z-40 -translate-x-1/2 rounded-full border border-pop-ink/40 bg-pop-sun/90 px-3 py-0.5 text-[10px] font-bold text-pop-ink"
    >
      Dev mode: sign-in not configured — tools run without login
    </div>
  );
}
