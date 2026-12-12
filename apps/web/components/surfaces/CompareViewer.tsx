'use client';

import React from 'react';
import { Download } from 'lucide-react';

export interface CompareSide {
  label: string;
  dataUrl: string | null;
  /** The file size in bytes, when there is one to show. */
  bytes?: number | null;
  /** Shown in place of the size, for example the pixel size of a picture. */
  caption?: string;
  format?: string;
}

export interface CompareResult {
  before: CompareSide;
  after: CompareSide;
  /** The saving in percent; null when the change is not a saving (a resize), so no bar is drawn. */
  savedPercent: number | null;
  qualityPercent?: number;
  /** A plain sentence about what changed, shown under the pictures. */
  summaryText?: string;
}

const kb = (bytes: number) =>
  bytes >= 1024 * 1024 * 1024 ? `${(bytes / 1024 ** 3).toFixed(1)} GB`
  : bytes >= 1024 * 1024 ? `${(bytes / 1024 ** 2).toFixed(1)} MB`
  : `${(bytes / 1024).toFixed(1)} KB`;

/** Before and after side by side: the two pictures, their sizes, and how much was saved. */
export function CompareViewer({ data, onDownload }: { data: CompareResult; onDownload?: () => void }) {
  const saved = data.savedPercent === null ? null : Math.max(0, Math.min(100, data.savedPercent));
  const sides = [data.before, data.after];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {sides.map((side) => (
          <figure key={side.label} className="overflow-hidden rounded-2xl border-2 border-pop-ink bg-canvas dark:border-black">
            <div className="flex h-52 items-center justify-center bg-[repeating-conic-gradient(#E5E7EB_0%_25%,#FFFFFF_0%_50%)] bg-[length:16px_16px] p-3 sm:h-64">
              {side.dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={side.dataUrl} alt={`${side.label} picture`} className="max-h-full max-w-full object-contain" />
              ) : (
                <div className="text-center">
                  <p className="font-display text-[30px] font-extrabold text-text-primary">{side.caption ?? (side.bytes ? kb(side.bytes) : '')}</p>
                  <p className="mt-1 text-[12px] font-semibold text-text-muted">file size</p>
                </div>
              )}
            </div>
            <figcaption className="flex items-center justify-between gap-2 border-t-2 border-pop-ink bg-surface px-3 py-2 dark:border-black">
              <span className="text-[12px] font-extrabold uppercase tracking-wider text-text-primary">{side.label}</span>
              <span className="font-mono text-[13px] font-bold text-text-primary">{side.caption ?? (side.bytes ? kb(side.bytes) : '')}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {data.summaryText && <p className="text-[13px] font-bold text-text-primary">{data.summaryText}</p>}

      {saved !== null && <div className="space-y-2">
        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-pop-ink bg-canvas dark:border-black" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={saved} aria-label="Space saved">
          <div className="h-full bg-pop-sun" style={{ width: `${saved}%` }} />
        </div>
        <p className="text-[13px] font-bold text-text-primary">
          Saved {saved}%: {kb(data.before.bytes ?? 0)} → {kb(data.after.bytes ?? 0)}
          {data.qualityPercent !== undefined && <span className="font-semibold text-text-muted"> · {data.qualityPercent}% quality</span>}
        </p>
      </div>}

      {onDownload && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-4 py-2 text-[13px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black"
          >
            <Download className="h-4 w-4" />
            Download
          </button>
        </div>
      )}
    </div>
  );
}
