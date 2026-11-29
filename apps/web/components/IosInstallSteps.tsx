'use client';

import React, { useEffect, useState } from 'react';
import { Share } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { isIosSafari } from '@/lib/install';

/** Fired by the install button on an iPhone or iPad. */
export const IOS_STEPS_EVENT = 'banao:ios-install-steps';

/**
 * How to add Banao Buzz to the Home Screen of an iPhone or iPad. Safari has no install button for websites, so the
 * install button opens these steps instead.
 */
export function IosInstallSteps() {
  const [open, setOpen] = useState(false);
  const [inSafari, setInSafari] = useState(true);

  useEffect(() => {
    const show = () => {
      setInSafari(isIosSafari(navigator.userAgent));
      setOpen(true);
    };
    window.addEventListener(IOS_STEPS_EVENT, show);
    return () => window.removeEventListener(IOS_STEPS_EVENT, show);
  }, []);

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Add Banao Buzz to your Home Screen" initialFocus="none">
      <div className="space-y-4 pb-2">
        {!inSafari && (
          <p role="note" className="rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3 text-[13px] font-bold leading-snug text-text-primary">
            On iPhone only Safari can add a site to the Home Screen. Open this page in Safari, then follow the steps below.
          </p>
        )}
        <ol className="space-y-3">
          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-sun font-display text-[13px] font-extrabold text-pop-ink dark:border-black">1</span>
            <span className="pt-0.5 text-[14px] font-semibold leading-snug text-text-primary">
              Tap the <Share className="mx-0.5 inline h-4 w-4 align-[-3px]" aria-label="Share" /> Share button at the bottom of Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-sun font-display text-[13px] font-extrabold text-pop-ink dark:border-black">2</span>
            <span className="pt-0.5 text-[14px] font-semibold leading-snug text-text-primary">
              Scroll down the list and tap <strong className="font-extrabold">Add to Home Screen</strong>.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-sun font-display text-[13px] font-extrabold text-pop-ink dark:border-black">3</span>
            <span className="pt-0.5 text-[14px] font-semibold leading-snug text-text-primary">
              Tap <strong className="font-extrabold">Add</strong> in the top right corner.
            </span>
          </li>
        </ol>
        <p className="text-[12.5px] font-semibold leading-relaxed text-text-muted">
          Banao Buzz then opens full screen from your Home Screen, and its tools keep working without a connection.
        </p>
      </div>
    </BottomSheet>
  );
}
