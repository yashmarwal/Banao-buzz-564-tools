'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ALL_TOOLS, READY_TOOLS, getToolsByCategory, getUserCategoryForTool } from '@banao/tool-registry';
import { MobileNativeShell } from '@/components/surfaces/mobile/MobileNativeShell';
import { StudioShell } from './StudioShell';

const DESKTOP_MIN_WIDTH = 768;

/** Also the only thing the server renders, so it carries real, crawlable copy rather than a bare spinner. */
function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-canvas px-6 text-center text-text-secondary">
      <h1 className="font-display text-[28px] font-extrabold tracking-tight text-text-primary">Buzz Studio</h1>
      <p className="max-w-md text-[13.5px] font-semibold leading-relaxed">
        Open several Banao Buzz tools as tabs, keep your work while you switch, and chain tools into finished packs.
        Everything runs in your browser.
      </p>
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />
      <span className="text-[12px] font-bold text-text-muted">Opening your Studio…</span>
    </div>
  );
}

function StudioRouter() {
  const params = useSearchParams();
  const toolParam = params.get('tool');
  const categoryParam = params.get('category');
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    // Once the desktop Studio is showing it stays: swapping to the mobile shell on a narrow window
    // (snap-to-half, docked DevTools) would unmount every open tab and lose typed inputs and uploads.
    // A narrow start can still upgrade to desktop when the window grows. Step D replaces this fallback.
    const update = () => setIsDesktop((prev) => (prev === true ? true : window.innerWidth >= DESKTOP_MIN_WIDTH));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Same resolution the old dashboard used, for the temporary mobile fallback (step D replaces it).
  const mobileInitialTool = useMemo(() => {
    if (toolParam) {
      const found = ALL_TOOLS.find((t) => t.slug === toolParam || t.id === toolParam);
      if (found) return found;
    } else if (categoryParam) {
      const inCategory = getToolsByCategory(categoryParam);
      if (inCategory.length > 0) return inCategory[0];
      const hidden = getToolsByCategory(categoryParam, true);
      if (hidden.length > 0) return hidden[0];
      const byUserCategory = READY_TOOLS.find((t) => getUserCategoryForTool(t) === categoryParam);
      if (byUserCategory) return byUserCategory;
    }
    return READY_TOOLS[0] || ALL_TOOLS[0];
  }, [toolParam, categoryParam]);

  if (isDesktop === null) return <Loading />;

  return isDesktop ? (
    <StudioShell initialToolSlug={toolParam} initialCategory={categoryParam} />
  ) : (
    <div className="min-h-screen bg-canvas text-text-primary">
      <MobileNativeShell initialTool={mobileInitialTool} initialCategory={categoryParam || undefined} />
    </div>
  );
}

export function StudioApp() {
  return (
    <Suspense fallback={<Loading />}>
      <StudioRouter />
    </Suspense>
  );
}
