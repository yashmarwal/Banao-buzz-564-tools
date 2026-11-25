'use client';

import React from 'react';
import { AlertTriangle, Clock, Info, X } from 'lucide-react';
import { expiringSoon, TRAY_WARN_MS, type TrayItem } from '@/lib/studio/tray';
import type { TrayNotice } from '@/hooks/useStudioWorkspace';

/** What the Tray knows about time: the current moment, and anything it has to tell the person. */
export interface TrayInfo {
  now: number;
  notice: TrayNotice;
  onDismissNotice: () => void;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Says plainly how long things are kept, warns before anything is deleted, and reports what was deleted.
 * Shared by the desktop drawer and the phone sheet.
 */
export function TrayNotices({ items, info }: { items: TrayItem[]; info: TrayInfo }) {
  const soon = expiringSoon(items, info.now);
  const { notice } = info;

  return (
    <div className="space-y-2 px-3 pt-3">
      {soon.length > 0 && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-pop-sun bg-pop-sun/25 px-3 py-2 text-[12.5px] font-bold leading-snug text-text-primary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {plural(soon.length, 'item', 'items')} will be deleted within {TRAY_WARN_MS / 3600000} hours. Download or send on anything you want to keep.
          </span>
        </p>
      )}

      {notice.deleted > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-xl border-2 border-border-strong bg-canvas px-3 py-2 text-[12.5px] font-semibold leading-snug text-text-primary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            {plural(notice.deleted, 'item was', 'items were')} deleted because {notice.deleted === 1 ? 'it was' : 'they were'} more than 24 hours old.
          </span>
          <button
            type="button"
            onClick={info.onDismissNotice}
            aria-label="Dismiss this message"
            className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-muted hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}

      {notice.saveFailed && items.length > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-xl border-2 border-border-strong bg-canvas px-3 py-2 text-[12.5px] font-semibold leading-snug text-text-primary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <span>This browser can&rsquo;t keep the Tray for later (storage is blocked or full). It works until you close or reload this page.</span>
        </p>
      )}

      {items.length > 0 && !notice.saveFailed && (
        <p className="flex items-center gap-1.5 px-1 text-[11.5px] font-semibold text-text-muted">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Kept on this device for 24 hours, then deleted automatically.
        </p>
      )}
    </div>
  );
}
