'use client';

import React from 'react';
import { MobileNativeShell } from './MobileNativeShell';
import { ToolItem } from '@banao/shared-types';

export interface MobileAppShellProps {
  initialTool?: ToolItem;
  initialCategory?: string;
}

export function MobileAppShell(props: MobileAppShellProps) {
  return <MobileNativeShell {...props} />;
}

export default MobileAppShell;
