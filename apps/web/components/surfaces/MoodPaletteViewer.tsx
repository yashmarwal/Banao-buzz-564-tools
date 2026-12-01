'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export interface MoodRole {
  role: string;
  label: string;
  hex: string;
  note: string;
}

export interface MoodPaletteResult {
  base: string;
  mood: string;
  moodLabel: string;
  description: string;
  roles: MoodRole[];
  contrast: { text: number; primary: number };
}

const passes = (ratio: number) => ratio >= 4.5;

/** The palette as swatches, a sample page using it, and whether the text is readable. */
export function MoodPaletteViewer({ data }: { data: MoodPaletteResult }) {
  const [copied, setCopied] = useState<string | null>(null);
  const role = (name: string) => data.roles.find((r) => r.role === name)?.hex ?? '#000000';

  const copy = (value: string, key: string) => {
    navigator.clipboard?.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const css = data.roles.map((r) => `--${r.role}: ${r.hex};`).join('\n');

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">{data.moodLabel} mood</p>
        <p className="mt-1 text-[14px] font-semibold text-text-primary">{data.description}</p>
      </div>

      {/* The five colours, side by side. Click a colour to copy its code. */}
      <div className="grid grid-cols-5 overflow-hidden rounded-2xl border-2 border-pop-ink shadow-toon-sm dark:border-black">
        {data.roles.map((r) => (
          <button
            key={r.role}
            type="button"
            onClick={() => copy(r.hex, r.role)}
            aria-label={`Copy ${r.label} colour ${r.hex}`}
            className="flex h-36 flex-col justify-end p-2 text-left transition-transform hover:-translate-y-1 sm:h-44 sm:p-3"
            style={{ background: r.hex, color: passes(contrastOf(r.hex, data)) ? '#fff' : '#000' }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-90">{r.label}</span>
            <span className="font-mono text-[12px] font-extrabold sm:text-[13px]">{copied === r.role ? 'Copied' : r.hex}</span>
          </button>
        ))}
      </div>
      <p className="text-[12px] text-text-muted">Primary: {role('primary')} · {data.roles.find((r) => r.role === 'primary')?.note}</p>

      {/* A small page using the palette, so the colours can be judged together. */}
      <div className="overflow-hidden rounded-2xl border-2 border-pop-ink dark:border-black" style={{ background: role('background'), color: role('text') }}>
        <div className="flex items-center justify-between gap-2 px-4 py-3" style={{ background: role('secondary') }}>
          <span className="text-[13px] font-extrabold" style={{ color: '#FFFFFF' }}>Your brand</span>
          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: role('accent'), color: '#FFFFFF' }}>New</span>
        </div>
        <div className="space-y-3 p-4">
          <h3 className="font-display text-[20px] font-extrabold leading-tight" style={{ color: role('text') }}>A heading in your text colour</h3>
          <p className="text-[13px] leading-relaxed">Body text sits on the background. It is set dark enough to read comfortably.</p>
          <button type="button" className="rounded-lg px-4 py-2 text-[13px] font-bold" style={{ background: role('primary'), color: '#FFFFFF' }}>
            Call to action
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-[12px] font-bold">
        <span className={`rounded-md border px-2 py-1 ${passes(data.contrast.text) ? 'border-emerald-600 text-emerald-700' : 'border-amber-600 text-amber-700'}`}>
          Text on background: {data.contrast.text}:1 {passes(data.contrast.text) ? '· readable' : '· too faint'}
        </span>
        <span className={`rounded-md border px-2 py-1 ${passes(data.contrast.primary) ? 'border-emerald-600 text-emerald-700' : 'border-amber-600 text-amber-700'}`}>
          Main colour on background: {data.contrast.primary}:1
        </span>
      </div>

      <div className="flex items-start gap-2 rounded-xl border-2 border-pop-ink bg-canvas p-3 dark:border-black">
        <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-[12px] text-text-primary">{css}</pre>
        <button
          type="button"
          onClick={() => copy(css, 'css')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface px-3 py-1.5 text-[12px] font-bold text-text-primary dark:border-black"
        >
          {copied === 'css' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied === 'css' ? 'Copied' : 'Copy CSS'}</span>
        </button>
      </div>
    </div>
  );
}

/** Contrast of a colour against the palette's background, for picking white or black text on it. */
function contrastOf(hex: string, data: MoodPaletteResult): number {
  const bg = data.roles.find((r) => r.role === 'background')?.hex ?? '#FFFFFF';
  const lum = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(h.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(hex), lum(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
