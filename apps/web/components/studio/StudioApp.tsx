'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { shouldUseMobileShell } from '@/lib/ui/sheet';
import { StudioShell } from './StudioShell';
import { MobileStudio } from './mobile/MobileStudio';

/** Also the only thing the server renders, so it carries real, crawlable copy rather than a bare spinner. */
function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-canvas px-6 text-center text-text-secondary">
      <h1 className="font-display text-[28px] font-extrabold tracking-tight text-text-primary">Buzz Studio</h1>
      <p className="max-w-md text-[13.5px] font-semibold leading-relaxed">
        Open several Banao Buzz tools as tabs, keep your work while you switch, and chain tools into finished packs.
        Everything runs in your browser.
      </p>
      <p className="max-w-md text-[13.5px] font-semibold leading-relaxed">
        Buzz Studio is a workspace for the free tools on Banao Buzz. Open as many tools as you like side by side, switch between them without losing what you typed,
        and send the result of one tool straight into the next. Ready-made packs chain tools for you: a quote becomes an invoice and then a receipt, a margin becomes a
        break-even point, and a shared bill becomes a list of who pays whom. Your files and numbers stay on your device, and a free account is all you need to run a tool.
      </p>
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />
      <span className="text-[12px] font-bold text-text-muted">Opening your Studio…</span>
      <div className="mt-2 flex w-full max-w-xs flex-col gap-2" aria-hidden="true">
        <div className="skeleton h-3 rounded-full" />
        <div className="skeleton mx-auto h-3 w-4/5 rounded-full" />
        <div className="skeleton mx-auto h-3 w-3/5 rounded-full" />
      </div>
    </div>
  );
}

function StudioRouter() {
  const params = useSearchParams();
  const toolParam = params.get('tool');
  const categoryParam = params.get('category');
  const [mode, setMode] = useState<'desktop' | 'mobile' | null>(null);

  useEffect(() => {
    // Decided once. Swapping shells later (rotating a phone, snapping a window) would unmount every open
    // tab and lose typed inputs and uploads, so whichever shell opens is the one that stays.
    setMode(
      (prev) =>
        prev ??
        (shouldUseMobileShell({
          width: window.innerWidth,
          height: window.innerHeight,
          coarsePointer: window.matchMedia('(pointer: coarse)').matches
        })
          ? 'mobile'
          : 'desktop')
    );
  }, []);

  if (mode === null) return <Loading />;

  return mode === 'mobile' ? (
    <MobileStudio initialToolSlug={toolParam} initialCategory={categoryParam} />
  ) : (
    <StudioShell initialToolSlug={toolParam} initialCategory={categoryParam} />
  );
}

export function StudioApp() {
  return (
    <Suspense fallback={<Loading />}>
      <StudioRouter />
    </Suspense>
  );
}
