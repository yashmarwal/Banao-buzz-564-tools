'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { TrayList } from '@/components/studio/TrayDrawer';
import type { TrayInfo } from '@/components/studio/TrayNotices';
import type { ToolLike, TrayItem } from '@/lib/studio/tray';
import { AppBar } from './AppBar';
import { SendSheet } from './SendSheet';

interface TrayScreenProps {
  items: TrayItem[];
  tools: ToolLike[];
  info: TrayInfo;
  onRemove: (id: string) => void;
  onClear: () => void;
  /** Pour an item into a tool; the phone then opens that tool. */
  onSendTo: (item: TrayItem, slug: string) => void;
  onOpenControl: () => void;
}

/** The Tray as a built-in app: everything you parked, how long it will be kept, and where to send it. */
export function TrayScreen({ items, tools, info, onRemove, onClear, onSendTo, onOpenControl }: TrayScreenProps) {
  const [sending, setSending] = useState<TrayItem | null>(null);

  return (
    <div className="flex h-full flex-col">
      <AppBar
        kicker="Built-in app"
        title={`Tray (${items.length})`}
        onOpenControl={onOpenControl}
        right={
          items.length > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-[13px] font-bold text-text-secondary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear all
            </button>
          ) : undefined
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <TrayList items={items} tools={tools} info={info} large onRemove={(id) => onRemove(id)} onSendTo={onSendTo} onSendRequest={setSending} />
      </div>

      <SendSheet
        open={sending !== null}
        onClose={() => setSending(null)}
        items={sending ? [sending] : []}
        tools={tools}
        onPick={(item, slug) => {
          onSendTo(item, slug);
          setSending(null);
        }}
      />
    </div>
  );
}
