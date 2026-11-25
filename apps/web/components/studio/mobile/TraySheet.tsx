'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { TrayList } from '@/components/studio/TrayDrawer';
import type { ToolLike, TrayItem } from '@/lib/studio/tray';
import type { TrayInfo } from '@/components/studio/TrayNotices';
import { SendSheet } from './SendSheet';

interface TraySheetProps {
  open: boolean;
  onClose: () => void;
  items: TrayItem[];
  tools: ToolLike[];
  onRemove: (id: string) => void;
  onClear: () => void;
  info: TrayInfo;
  onSendTo: (item: TrayItem, slug: string) => void;
}

/** Everything you parked, with the same actions as the desktop drawer, at phone size. */
export function TraySheet({ open, onClose, items, tools, onRemove, onClear, onSendTo, info }: TraySheetProps) {
  const [sending, setSending] = useState<TrayItem | null>(null);

  return (
    <>
      <BottomSheet open={open} onClose={onClose} title={`Tray (${items.length})`} tall initialFocus="none">
        {items.length > 0 && (
          <div className="flex justify-end pb-1">
            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-bold text-text-secondary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear all
            </button>
          </div>
        )}
        <div className="-mx-3">
          <TrayList items={items} tools={tools} info={info} large onRemove={(id) => onRemove(id)} onSendTo={onSendTo} onSendRequest={setSending} />
        </div>
      </BottomSheet>

      <SendSheet
        open={sending !== null}
        onClose={() => setSending(null)}
        items={sending ? [sending] : []}
        tools={tools}
        onPick={(item, slug) => {
          onSendTo(item, slug);
          setSending(null);
          onClose(); // the tool just opened in the background; take the person to it
        }}
      />
    </>
  );
}
