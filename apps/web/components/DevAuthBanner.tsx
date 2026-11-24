'use client';

import { useAuth } from '@/context/AuthContext';
import { devAuthBypass } from '@/lib/env';

/** Local-dev only: tells you tools are running without login because Supabase isn't configured. */
export function DevAuthBanner() {
  const { isSignedIn } = useAuth();
  if (!devAuthBypass || isSignedIn) return null;
  return (
    <div
      role="status"
      className="fixed bottom-3 left-3 z-40 max-w-[16rem] rounded-xl border-2 border-pop-ink bg-pop-sun px-3 py-2 text-[11px] font-extrabold leading-snug text-pop-ink shadow-toon-sm"
    >
      Dev mode: sign-in not configured — tools run without login.
    </div>
  );
}
