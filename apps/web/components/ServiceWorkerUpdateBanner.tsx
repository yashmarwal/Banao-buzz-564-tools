'use client';

import { useDelayedUnmount } from '@/hooks/useDelayedUnmount';
import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

export function ServiceWorkerUpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;

      // If a worker is already waiting (e.g. from a background fetch)
      if (reg.waiting) {
        setWaitingWorker(reg.waiting);
        setShowBanner(true);
      }

      // Listen for newly installed workers that enter waiting state
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setWaitingWorker(newWorker);
            setShowBanner(true);
          }
        });
      });
    }).catch(() => {});

    // Reload when a NEW worker takes over an already-controlled page (the user pressed "Update Now").
    // On a first visit there is no controller yet: the first worker installing and claiming the page also
    // fires `controllerchange`, and reloading then would wipe whatever the visitor just typed or ran.
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }, []);

  const handleUpdate = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    setShowBanner(false);
  };

  const { mounted, closing } = useDelayedUnmount(showBanner);
  if (!mounted) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-50 max-w-sm w-full bg-surface border border-border-subtle rounded-xl p-4 shadow-xl text-text-primary flex items-start gap-3 ${closing ? 'banner-out' : 'banner-in'}`}
    >
      <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0.5">
        <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="text-xs font-bold text-text-primary">Update Available</h4>
        <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">
          A new version of Banao Buzz has been cached for offline use.
        </p>

        <div className="flex items-center gap-2 mt-2.5">
          <button
            onClick={handleUpdate}
            className="py-1 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            Update Now
          </button>
          <button
            onClick={() => setShowBanner(false)}
            className="py-1 px-2 text-[11px] text-text-muted hover:text-text-primary transition-colors cursor-pointer"
          >
            Later
          </button>
        </div>
      </div>

      <button
        onClick={() => setShowBanner(false)}
        className="text-text-muted hover:text-text-primary p-1 rounded-md transition-colors"
        aria-label="Dismiss update notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
