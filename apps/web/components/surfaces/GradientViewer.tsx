'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export interface GradientResult {
  background: string;
  css: string;
  type: string;
  color1: string;
  color2: string;
  angle: number;
}

/** The gradient itself, large, with its CSS underneath and a Copy button. */
export function GradientViewer({ data }: { data: GradientResult }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(data.css);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div
        role="img"
        aria-label={`${data.type} gradient from ${data.color1} to ${data.color2}`}
        className="h-56 w-full rounded-2xl border-2 border-pop-ink shadow-toon-sm dark:border-black sm:h-72"
        style={{ background: data.background }}
      />

      <div className="flex flex-wrap items-center gap-3 text-[12px] font-bold text-text-secondary">
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-pop-ink dark:border-black" style={{ background: data.color1 }} />
          {data.color1}
        </span>
        <span aria-hidden="true">→</span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-pop-ink dark:border-black" style={{ background: data.color2 }} />
          {data.color2}
        </span>
      </div>

      <div className="flex items-start gap-2 rounded-xl border-2 border-pop-ink bg-canvas p-3 dark:border-black">
        <code className="min-w-0 flex-1 break-all font-mono text-[13px] text-text-primary">{data.css}</code>
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface px-3 py-1.5 text-[12px] font-bold text-text-primary dark:border-black"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied' : 'Copy CSS'}</span>
        </button>
      </div>
    </div>
  );
}
