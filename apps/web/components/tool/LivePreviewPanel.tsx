'use client';

import React from 'react';
import { ResultViewRenderer } from '../surfaces/ResultViewRenderer';

/**
 * The live preview beside a form: what the result will look like as the person types, and the button that makes the
 * file. The result card itself is drawn by ResultViewRenderer.
 */
export function LivePreviewPanel({ view, toolTitle, onCreate, executing }: {
  view: any;
  toolTitle: string;
  onCreate: () => void;
  executing: boolean;
}) {
  return (
    <div className="min-w-0 space-y-2 lg:sticky lg:top-24">
      <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Live preview</p>
      <ResultViewRenderer view={view} toolTitle={toolTitle} />
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onCreate}
          disabled={executing}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-4 py-2 text-[13px] font-extrabold text-pop-ink shadow-toon-sm disabled:opacity-60 dark:border-black"
        >
          {executing ? 'Creating PDF…' : 'Create PDF'}
        </button>
        <span className="text-[12px] text-text-muted">Your file is made on this device.</span>
      </div>
    </div>
  );
}
