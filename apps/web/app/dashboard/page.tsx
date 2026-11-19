'use client';

import React, { useState, useEffect, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { ALL_TOOLS } from '@banao/tool-registry';
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary';

const WorkstationLoadingFallback = () => (
  <div className="flex flex-col items-center justify-center h-screen w-screen bg-[#F6F7F9] text-[#6B7280]">
    <div className="w-8 h-8 border-3 border-[#0F62FE] border-t-transparent rounded-full animate-spin mb-3" />
    <span className="font-mono text-xs uppercase tracking-wider text-[#4B5563]">Loading Enterprise Workstation...</span>
  </div>
);

const DesktopWorkstation = dynamic(
  () => import('@/components/surfaces/desktop/DesktopWorkstation'),
  {
    ssr: false,
    loading: WorkstationLoadingFallback
  }
);

const MobileNativeShell = dynamic(
  () => import('@/components/surfaces/mobile/MobileNativeShell'),
  {
    ssr: false,
    loading: WorkstationLoadingFallback
  }
);

function DashboardContent() {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const searchParams = useSearchParams();

  const toolParam = searchParams.get('tool');
  const categoryParam = searchParams.get('category');

  const initialTool = toolParam 
    ? ALL_TOOLS.find(t => t.slug === toolParam || t.id === toolParam) 
    : undefined;

  useEffect(() => {
    setMounted(true);
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  if (!mounted) {
    return <WorkstationLoadingFallback />;
  }

  return (
    <ClientErrorBoundary
      fallbackTitle="Workstation State Recovery"
      fallbackMessage="The interactive workstation encountered a client render anomaly. No user inputs were transferred outside local RAM."
    >
      {isMobile ? (
        <MobileNativeShell initialTool={initialTool} />
      ) : (
        <DesktopWorkstation initialTool={initialTool} initialCategory={categoryParam || undefined} />
      )}
    </ClientErrorBoundary>
  );
}

export default function DashboardRoute() {
  return (
    <Suspense fallback={<WorkstationLoadingFallback />}>
      <DashboardContent />
    </Suspense>
  );
}
