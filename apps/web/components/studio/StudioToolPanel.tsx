'use client';

import { AnimatedCheck } from '@/components/motion/AnimatedCheck';
import React, { useState } from 'react';
import { Inbox } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { useToolSession } from '@/hooks/useToolSession';
import { useToolPrefill } from '@/hooks/useToolPrefill';
import { newId, useSendableItems } from '@/hooks/useSendableItems';
import { ToolInputPane, getActionButtonLabel } from '@/components/tool/ToolInputPane';
import { ResultPanel } from '@/components/tool/ResultPanel';
import { CurrencySelect } from '@/components/CurrencySelect';
import { LiveToolSurface } from '@/components/tool/LiveToolSurface';
import { isLiveTool } from '@/lib/studio/liveTools';
import { FavouriteButton } from '@/app/tool/[slug]/FavouriteButton';
import { useStudioActions } from './StudioActions';
import { SendToMenu } from './SendToMenu';

interface StudioToolPanelProps {
  tool: ToolItem;
  /** Only the visible tab owns the Ctrl+Enter shortcut. */
  active: boolean;
  /** Values sent in from another tool via the Tray. Each new `token` is applied once. */
  prefill?: { token: number; values: Record<string, any> };
  /** Called once the prefill has been applied, so the host can drop it (frees the bytes; reopening starts empty). */
  onPrefillApplied?: () => void;
}

/** One open tool inside the desktop Studio: inputs on the left, result on the right. */
export function StudioToolPanel({ tool, active, prefill, onPrefillApplied }: StudioToolPanelProps) {
  // A live tool (a timer, a tester) works in place: it has no Run step and no result page.
  const live = isLiveTool(tool);
  const session = useToolSession(tool, { shortcut: active && !live });
  const {
    showCurrencyPicker, resultRef, inputs, setInputs, output, setOutput,
    errorDetails, setErrorDetails, executing, progressText, executionTime, copied,
    handleCopy, handleDownload, handleReset
  } = session;

  useToolPrefill(session, prefill, onPrefillApplied);

  const hasResult = output !== null || errorDetails !== null;

  // What this result can offer the Tray / other tools.
  const { addToTray, sendTo, tools } = useStudioActions();
  const sendable = useSendableItems(tool, output, errorDetails);
  const [sentToTray, setSentToTray] = useState(false);

  const sendToTray = () => {
    // fresh ids every time, so pressing it twice never produces two items with the same id
    addToTray(sendable.map((item) => ({ ...item, id: newId(), createdAt: Date.now() })));
    setSentToTray(true);
    setTimeout(() => setSentToTray(false), 2000);
  };

  const extraActions =
    sendable.length > 0 ? (
      <>
        <button
          type="button"
          onClick={sendToTray}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface px-3 text-[12px] font-bold text-text-primary shadow-toon-sm transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
        >
          {sentToTray ? <AnimatedCheck className="h-3.5 w-3.5 text-emerald-600" /> : <Inbox className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{sentToTray ? 'Sent to Tray' : 'Send to Tray'}</span>
        </button>
        <SendToMenu
          items={sendable}
          tools={tools}
          excludeSlug={tool.slug}
          onPick={(item, slug) => sendTo({ ...item, id: newId() }, slug)}
        />
      </>
    ) : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b-2 border-border-subtle px-5 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">{tool.category}</p>
          <h2 className="truncate font-display text-[22px] font-extrabold leading-tight tracking-[-0.01em] text-text-primary">
            {tool.title}
          </h2>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {showCurrencyPicker && <CurrencySelect />}
          <FavouriteButton toolId={tool.id} toolTitle={tool.title} />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-2 lg:overflow-hidden">
        <section aria-label={`${tool.title} inputs`} className="min-h-0 rounded-2xl border-2 border-border-strong bg-surface p-4 lg:overflow-y-auto">
          <ToolInputPane tool={tool} session={session} hideActions={live} />
        </section>

        <section aria-label={`${tool.title} result`} className="min-h-0 rounded-2xl border-2 border-border-strong bg-surface p-4 lg:overflow-y-auto">
          {live ? (
            <LiveToolSurface tool={tool} inputs={inputs} />
          ) : hasResult ? (
            <ResultPanel
              tool={tool}
              inputs={inputs}
              output={output}
              errorDetails={errorDetails}
              executionTime={executionTime}
              copied={copied}
              resultRef={resultRef}
              onCopy={handleCopy}
              onDownload={handleDownload}
              onReset={handleReset}
              extraActions={extraActions}
              onLoadSample={(sample) => {
                setInputs((prev) => ({ ...prev, ...sample }));
                setErrorDetails(null);
                setOutput(null);
              }}
            />
          ) : (
            <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-1 px-6 text-center">
              <p className="font-display text-[15px] font-extrabold text-text-primary">
                {executing ? (progressText || 'Working on it…') : 'Your result will appear here'}
              </p>
              <p className="max-w-xs text-[12.5px] font-semibold leading-relaxed text-text-muted">
                Fill in the fields, then press {getActionButtonLabel(tool, false)} or Ctrl+Enter.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
