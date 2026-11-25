'use client';

import React, { useMemo } from 'react';
import { m } from 'framer-motion';
import { getToolsByUserCategory } from '@banao/tool-registry';
import type { ToolItem } from '@banao/shared-types';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { riseIn, stagger } from '@/lib/motion';
import { ToolIcon } from './AppIcon';

interface FolderSheetProps {
  open: boolean;
  onClose: () => void;
  /** The category folder to show. */
  category: { id: string; name: string } | null;
  runningSlugs: Set<string>;
  onOpenTool: (tool: ToolItem) => void;
}

/** A category folder opened: all its apps as icons. */
export function FolderSheet({ open, onClose, category, runningSlugs, onOpenTool }: FolderSheetProps) {
  const tools = useMemo(() => (category ? getToolsByUserCategory(category.id as never) : []), [category]);

  return (
    <BottomSheet open={open} onClose={onClose} title={category?.name ?? 'Folder'} tall initialFocus="none">
      <m.ul className="grid grid-cols-4 gap-x-1 gap-y-2 pt-1" variants={stagger(0.02, 0.04)} initial="hidden" animate="show">
        {tools.map((tool) => (
          <m.li key={tool.id} variants={riseIn}>
            <ToolIcon
              tool={tool}
              running={runningSlugs.has(tool.slug)}
              onOpen={() => {
                onOpenTool(tool);
                onClose();
              }}
            />
          </m.li>
        ))}
      </m.ul>
    </BottomSheet>
  );
}
