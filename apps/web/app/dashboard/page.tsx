'use client';

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { ALL_TOOLS, READY_TOOLS, getToolsByCategory, getUserCategoryForTool } from '@banao/tool-registry';
import { DesktopWorkstation } from '@/components/surfaces/desktop/DesktopWorkstation';
import { MobileNativeShell } from '@/components/surfaces/mobile/MobileNativeShell';

function DashboardContent() {
  const searchParams = useSearchParams();
  const toolParam = searchParams.get('tool');
  const categoryParam = searchParams.get('category');

  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const initialTool = useMemo(() => {
    if (toolParam) {
      const found = ALL_TOOLS.find(t => t.slug === toolParam || t.id === toolParam);
      if (found) return found;
    } else if (categoryParam) {
      const catTools = getToolsByCategory(categoryParam);
      if (catTools.length > 0) return catTools[0];
      const allCatTools = getToolsByCategory(categoryParam, true);
      if (allCatTools.length > 0) return allCatTools[0];
      const userCatTool = READY_TOOLS.find(t => getUserCategoryForTool(t) === categoryParam);
      if (userCatTool) return userCatTool;
    }
    return READY_TOOLS[0] || ALL_TOOLS[0];
  }, [toolParam, categoryParam]);

  if (isMobile === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-canvas text-text-secondary">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs uppercase font-semibold text-text-muted">Loading Workstation...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      {isMobile ? (
        <MobileNativeShell initialTool={initialTool} initialCategory={categoryParam || undefined} />
      ) : (
        <DesktopWorkstation initialTool={initialTool} initialCategory={categoryParam || undefined} />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-canvas text-text-secondary">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-3" />
          <span className="text-xs uppercase font-semibold text-text-muted">Loading Workstation...</span>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
