'use client';

import React, { useState, useEffect } from 'react';
import { DesktopWorkstation } from '@/components/surfaces/desktop/DesktopWorkstation';
import { MobileNativeShell } from '@/components/surfaces/mobile/MobileNativeShell';

export default function DashboardRoute() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  return isMobile ? <MobileNativeShell /> : <DesktopWorkstation />;
}
