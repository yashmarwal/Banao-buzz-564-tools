'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ToolItem } from '@banao/shared-types';
import { getToolDefinition, runToolEngine, type ResultView } from '@banao/tool-engines';
import { ResultViewRenderer } from '@/components/surfaces/ResultViewRenderer';
import { useAuth } from '@/context/AuthContext';

interface LiveToolSurfaceProps {
  tool: ToolItem;
  /** The tool's settings, as typed in the inputs next to this screen. The screen follows them. */
  inputs: Record<string, any>;
  /** Told what the screen currently shows (or null), so a phone's Recents card can preview it. */
  onView?: (view: ResultView | null) => void;
}

/**
 * A live tool's screen (see isLiveTool): it is set up from the settings and works in place, with no Run step.
 * It follows the same rule as every tool: you sign in before it works, and the first time you use it is recorded.
 */
export function LiveToolSurface({ tool, inputs, onView }: LiveToolSurfaceProps) {
  // canRun: signed in, or the local-dev bypass. The same gate Run uses.
  const { canRun, requireAuth, recordToolUsage } = useAuth();
  const slug = tool.slug || tool.id;
  const def = getToolDefinition(slug);
  // Only the tool's own settings decide the screen, so unrelated changes (a file being read, say) do not reset it.
  const settingsKey = JSON.stringify((def?.inputs ?? []).map((field) => inputs[field.id] ?? null));

  const [view, setView] = useState<ResultView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onViewRef = useRef(onView);
  onViewRef.current = onView;

  useEffect(() => {
    let alive = true;
    runToolEngine(slug, { ...inputs }).then((res) => {
      if (!alive) return;
      if (res.success) {
        setView(res.resultView);
        setError(null);
        onViewRef.current?.(res.resultView);
      } else {
        setView(null);
        setError(res.error.message);
        onViewRef.current?.(null);
      }
    });
    return () => {
      alive = false;
    };
    // the settings are read through settingsKey; inputs itself changes on every keystroke elsewhere
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, settingsKey]);

  useEffect(() => {
    if (canRun) void recordToolUsage(tool.id, tool.categoryId);
    // once per tool, when someone is allowed to use it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canRun, tool.id]);

  if (!canRun) {
    return (
      <div className="space-y-3 rounded-2xl border-2 border-border-strong bg-canvas p-4">
        <p className="font-display text-[15px] font-extrabold text-text-primary">Sign in to use this tool</p>
        <p className="text-[13px] font-semibold leading-relaxed text-text-muted">
          Every tool is free. Sign in with your Google account: no payment, no watermark, no limits.
        </p>
        <button
          type="button"
          onClick={() => requireAuth()}
          className="inline-flex min-h-11 items-center rounded-xl border-2 border-pop-ink bg-accent px-4 font-display text-[13px] font-extrabold text-white shadow-toon-sm dark:border-black"
        >
          Sign in
        </button>
      </div>
    );
  }
  if (error) {
    return <p role="alert" className="rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3 text-[13px] font-bold text-text-primary">{error}</p>;
  }
  if (!view) {
    return <div className="skeleton h-48 rounded-2xl" role="status" aria-label="Setting up the tool" />;
  }
  return <ResultViewRenderer view={view} toolTitle={tool.title} />;
}
