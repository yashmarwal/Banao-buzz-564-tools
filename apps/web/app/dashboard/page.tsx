'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

const DesktopWorkstation = dynamic(
  () => import('@/components/surfaces/desktop/DesktopWorkstation').then((mod) => mod.DesktopWorkstation),
  { ssr: false }
);

const MobileNativeShell = dynamic(
  () => import('@/components/surfaces/mobile/MobileNativeShell').then((mod) => mod.MobileNativeShell),
  { ssr: false }
);

export default function DashboardRoute() {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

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
    return (
      <div className="flex flex-col items-center justify-center h-screen w-screen bg-[#F6F7F9] text-[#6B7280]">
        <div className="w-7 h-7 border-2 border-[#0F62FE] border-t-transparent rounded-full animate-spin mb-3" />
        <span className="font-mono text-xs uppercase tracking-wider">Loading Workstation Environment...</span>
      </div>
    );
  }

  return isMobile ? <MobileNativeShell /> : <DesktopWorkstation />;
}
