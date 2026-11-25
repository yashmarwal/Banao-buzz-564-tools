'use client';

import React from 'react';
import { X, ImageOff } from 'lucide-react';

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Quick spots for the places stamps usually live. Fractions of the picture. */
const SPOTS: { label: string; box: Region }[] = [
  { label: 'Bottom right', box: { x: 0.7, y: 0.9, w: 0.29, h: 0.09 } },
  { label: 'Bottom left', box: { x: 0.01, y: 0.9, w: 0.29, h: 0.09 } },
  { label: 'Top right', box: { x: 0.7, y: 0.01, w: 0.29, h: 0.09 } },
  { label: 'Top left', box: { x: 0.01, y: 0.01, w: 0.29, h: 0.09 } },
  { label: 'Centre', box: { x: 0.35, y: 0.45, w: 0.3, h: 0.1 } }
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Lets a person mark boxes on their picture: drag with a mouse or finger, or tap a quick spot. The boxes are kept as
 * fractions of the picture's size, so they stay put however the picture is shown.
 */
export function RegionPicker({
  fieldId,
  label,
  imageSrc,
  value,
  onChange,
  max = 8
}: {
  fieldId: string;
  label: string;
  imageSrc: string;
  value: Region[];
  onChange: (next: Region[]) => void;
  max?: number;
}) {
  const surface = React.useRef<HTMLDivElement>(null);
  const [draft, setDraft] = React.useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  if (!imageSrc) {
    return (
      <div id={fieldId} className="flex min-h-[96px] items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border-strong bg-canvas px-4 py-5 text-center text-[12px] font-semibold text-text-muted">
        <ImageOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Upload your picture above, then mark the watermark here.</span>
      </div>
    );
  }

  const pointAt = (e: React.PointerEvent) => {
    const box = surface.current!.getBoundingClientRect();
    return { x: clamp01((e.clientX - box.left) / box.width), y: clamp01((e.clientY - box.top) / box.height) };
  };

  const finish = (e: React.PointerEvent) => {
    if (!draft) return;
    const end = pointAt(e);
    const box = {
      x: Math.min(draft.x0, end.x),
      y: Math.min(draft.y0, end.y),
      w: Math.abs(end.x - draft.x0),
      h: Math.abs(end.y - draft.y0)
    };
    setDraft(null);
    // A tap or a tiny wiggle is not a box.
    if (box.w >= 0.01 && box.h >= 0.01 && value.length < max) onChange([...value, box]);
  };

  const live = draft && {
    x: Math.min(draft.x0, draft.x1),
    y: Math.min(draft.y0, draft.y1),
    w: Math.abs(draft.x1 - draft.x0),
    h: Math.abs(draft.y1 - draft.y0)
  };
  const place = (b: Region): React.CSSProperties => ({ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` });
  const full = value.length >= max;

  return (
    <div id={fieldId} role="group" aria-label={label} className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-text-muted">Quick spots:</span>
        {SPOTS.map((spot) => (
          <button
            key={spot.label}
            type="button"
            disabled={full}
            onClick={() => onChange([...value, spot.box])}
            className="min-h-[36px] rounded-full border-2 border-border-strong bg-surface px-3 text-[11.5px] font-extrabold text-text-primary hover:border-pop-ink disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {spot.label}
          </button>
        ))}
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="min-h-[36px] rounded-full border-2 border-border-strong bg-surface px-3 text-[11.5px] font-extrabold text-pop-coral hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Clear all
          </button>
        )}
      </div>

      <div
        ref={surface}
        data-region-surface
        className="relative mx-auto w-fit max-w-full touch-none select-none overflow-hidden rounded-xl border-2 border-pop-ink bg-white dark:border-black"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('[data-region-remove]')) return;
          e.preventDefault();
          // Keep following the finger or mouse even if it slides off the picture. Not every pointer can be captured.
          try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* the drag still works while it stays on the picture */ }
          const p = pointAt(e);
          setDraft({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
        }}
        onPointerMove={(e) => {
          if (!draft) return;
          const p = pointAt(e);
          setDraft({ ...draft, x1: p.x, y1: p.y });
        }}
        onPointerUp={finish}
        onPointerCancel={() => setDraft(null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc} alt="Your picture. Drag across it to mark what to remove." draggable={false} className="block max-h-[360px] w-auto max-w-full cursor-crosshair" />
        {value.map((box, i) => (
          <div key={i} data-region-box style={place(box)} className="pop-in pointer-events-none absolute border-2 border-pop-coral bg-pop-coral/25">
            <span className="absolute left-0 top-0 -translate-y-full rounded-t bg-pop-coral px-1 text-[10px] font-extrabold leading-4 text-white">{i + 1}</span>
            <button
              type="button"
              data-region-remove
              aria-label={`Remove box ${i + 1}`}
              onClick={(e) => { e.stopPropagation(); onChange(value.filter((_, j) => j !== i)); }}
              className="pointer-events-auto absolute right-0 top-0 flex h-6 w-6 items-center justify-center rounded-bl bg-pop-coral text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
        {live && <div style={place(live)} className="pointer-events-none absolute border-2 border-dashed border-pop-coral bg-pop-coral/20" />}
      </div>

      <p className="text-center text-[11.5px] font-semibold text-text-muted" aria-live="polite">
        {value.length === 0 ? 'Drag across the picture to mark the watermark.' : `${value.length} box${value.length === 1 ? '' : 'es'} marked${full ? ' (the most allowed)' : ''}.`}
      </p>
    </div>
  );
}
