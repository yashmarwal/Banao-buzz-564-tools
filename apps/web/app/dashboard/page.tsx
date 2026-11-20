'use client';

import React, { useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ALL_TOOLS, READY_TOOLS, getToolsByCategory } from '@banao/tool-registry';

function DashboardRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const toolParam = searchParams.get('tool');
    const categoryParam = searchParams.get('category');

    let targetSlug = READY_TOOLS[0]?.slug || 'mortgage-amortization-calculator';

    if (toolParam) {
      const found = ALL_TOOLS.find(t => t.slug === toolParam || t.id === toolParam);
      if (found) targetSlug = found.slug;
    } else if (categoryParam) {
      const catTools = getToolsByCategory(categoryParam);
      if (catTools.length > 0) {
        targetSlug = catTools[0].slug;
      } else {
        const allCatTools = getToolsByCategory(categoryParam, true);
        if (allCatTools.length > 0) targetSlug = allCatTools[0].slug;
      }
    }

    router.replace(`/tool/${targetSlug}`);
  }, [searchParams, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-canvas text-text-secondary">
      <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-3" />
      <span className="text-xs uppercase font-semibold text-text-muted">
        Opening utility...
      </span>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-canvas text-text-secondary">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-3" />
          <span className="text-xs uppercase font-semibold text-text-muted">
            Loading...
          </span>
        </div>
      }
    >
      <DashboardRedirect />
    </Suspense>
  );
}
