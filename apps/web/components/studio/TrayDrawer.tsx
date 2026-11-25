'use client';

import React, { useRef, useState } from 'react';
import { X, FileText, AlignLeft, Download, Copy, Trash2, Send } from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import { AnimatedCheck } from '@/components/motion/AnimatedCheck';
import { useDelayedUnmount } from '@/hooks/useDelayedUnmount';
import { SPRING } from '@/lib/motion';
import { formatBytes, formatTimeLeft, trayExpiresAt, TRAY_WARN_MS, type ToolLike, type TrayItem } from '@/lib/studio/tray';
import { TrayNotices, type TrayInfo } from './TrayNotices';
import { saveFile } from '@/lib/tool/saveFile';
import { SendToMenu } from './SendToMenu';

interface TrayDrawerProps {
  items: TrayItem[];
  open: boolean;
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  tools: ToolLike[];
  onSendTo: (item: TrayItem, slug: string) => void;
  info: TrayInfo;
}

/** One parked result with its actions. `large` gives phone-sized touch targets and swaps the popover for `onSendRequest`. */
export function TrayRow({
  item, tools, onRemove, onSendTo, onSendRequest, now, large = false
}: {
  item: TrayItem;
  now: number;
  tools: ToolLike[];
  onRemove: () => void;
  onSendTo: (item: TrayItem, slug: string) => void;
  onSendRequest?: (item: TrayItem) => void;
  large?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const isText = item.kind === 'text';

  const download = () =>
    saveFile(
      isText
        ? { filename: `${item.name}.txt`, mimeType: 'text/plain;charset=utf-8;', content: item.text ?? '' }
        : { filename: item.name, mimeType: item.mimeType, content: item.bytes ?? new Uint8Array(0) }
    );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(item.text ?? '');
    } catch {
      return; // clipboard blocked: do not claim success
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const buttonClass = `inline-flex ${large ? 'h-11 px-3 text-[13px]' : 'h-8 px-2.5 text-[12px]'} items-center gap-1.5 rounded-lg border-2 border-border-strong bg-surface font-bold text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`;

  return (
    <m.li
      layout
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: SPRING.soft }}
      exit={{ opacity: 0, x: 40, scale: 0.95, transition: { duration: 0.18 } }}
      className="rounded-xl border-2 border-border-strong bg-canvas p-3"
    >
      <div className="flex items-start gap-2.5">
        {isText ? (
          <AlignLeft className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        ) : (
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-extrabold text-text-primary">{item.name}</p>
          <p className="truncate text-[11px] font-semibold text-text-muted">
            {formatBytes(item.size)} · from {item.source}
          </p>
          {(() => {
            const left = trayExpiresAt(item) - now;
            const soon = left <= TRAY_WARN_MS;
            return (
              <p className={`mt-0.5 text-[11px] font-bold ${soon ? 'text-red-700 dark:text-red-400' : 'text-text-muted'}`}>
                Deletes in {formatTimeLeft(left)}
              </p>
            );
          })()}
          {isText && (
            <p className="mt-1.5 line-clamp-2 break-words text-[12px] font-semibold leading-snug text-text-secondary">{item.text}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          data-tray-remove
          data-tray-id={item.id}
          aria-label={`Remove ${item.name}`}
          title="Remove from Tray"
          className={`flex ${large ? 'h-11 w-11' : 'h-7 w-7'} shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surface hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={download} className={buttonClass}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download
        </button>
        {isText && (
          <button type="button" onClick={copy} className={buttonClass}>
            {copied ? <AnimatedCheck className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
        {onSendRequest ? (
          <button type="button" onClick={() => onSendRequest(item)} className={buttonClass}>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send to…
          </button>
        ) : (
          <SendToMenu items={[item]} tools={tools} onPick={onSendTo} compact={false} />
        )}
      </div>
    </m.li>
  );
}

/** The Tray's contents, or its empty state. Shared by the desktop drawer and the phone sheet. */
export function TrayList({
  items, tools, onRemove, onSendTo, onSendRequest, info, large = false, listRef
}: {
  info: TrayInfo;
  items: TrayItem[];
  tools: ToolLike[];
  onRemove: (id: string, index: number) => void;
  onSendTo: (item: TrayItem, slug: string) => void;
  onSendRequest?: (item: TrayItem) => void;
  large?: boolean;
  listRef?: React.Ref<HTMLUListElement>;
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <TrayNotices items={items} info={info} />
        <div className="flex flex-1 flex-col items-center justify-center gap-1 px-6 py-8 text-center">
          <p className="font-display text-[15px] font-extrabold text-text-primary">Nothing in the Tray yet</p>
          <p className="text-[12.5px] font-semibold leading-relaxed text-text-muted">
            Run a tool, then press Send to Tray to keep its result here. From here you can send it into another tool.
            Results stay on this device for 24 hours, then are deleted automatically.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
    <TrayNotices items={items} info={info} />
    <ul ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item, index) => (
          <TrayRow
            key={item.id}
            item={item}
            now={info.now}
            tools={tools}
            large={large}
            onRemove={() => onRemove(item.id, index)}
            onSendTo={onSendTo}
            onSendRequest={onSendRequest}
          />
        ))}
      </AnimatePresence>
    </ul>
    </div>
  );
}

/** Results parked for later. Kept on this device for 24 hours, then deleted; nothing is uploaded. */
export function TrayDrawer({ items, open, onClose, onRemove, onClear, tools, onSendTo, info }: TrayDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Removing or clearing deletes the button that had focus; hand focus on so keyboard users are not dropped to the page.
  const removeAt = (id: string, index: number) => {
    onRemove(id);
    requestAnimationFrame(() => {
      const buttons = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-tray-remove]') ?? []).filter((b) => b.getAttribute('data-tray-id') !== id);
      const next = buttons.length > 0 ? buttons[Math.min(index, buttons.length - 1)] : closeRef.current;
      next?.focus();
    });
  };
  const clearAll = () => {
    onClear();
    requestAnimationFrame(() => closeRef.current?.focus());
  };

  const { mounted, closing } = useDelayedUnmount(open);
  if (!mounted) return null;

  return (
    <aside id="studio-tray" aria-label="Tray" inert={closing} className={`${closing ? 'drawer-out' : 'drawer-in'} flex w-80 shrink-0 flex-col border-l-2 border-pop-ink bg-surface dark:border-black`}>
      <div className="flex items-center gap-2 border-b-2 border-border-subtle px-3 py-2.5">
        <h2 className="flex-1 font-display text-[16px] font-extrabold text-text-primary">
          Tray <span className="text-[12px] font-bold text-text-muted">({items.length})</span>
        </h2>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] font-bold text-text-secondary hover:bg-canvas hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear all
          </button>
        )}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close Tray"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-canvas hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <TrayList items={items} tools={tools} onRemove={removeAt} onSendTo={onSendTo} info={info} listRef={listRef} />
    </aside>
  );
}
