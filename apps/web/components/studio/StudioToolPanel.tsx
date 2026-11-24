'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Inbox } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { resultToTrayItems, type TrayItem } from '@/lib/studio/tray';
import { useToolSession } from '@/hooks/useToolSession';
import { ToolInputPane, getActionButtonLabel } from '@/components/tool/ToolInputPane';
import { ResultPanel } from '@/components/tool/ResultPanel';
import { CurrencySelect } from '@/components/CurrencySelect';
import { FavouriteButton } from '@/app/tool/[slug]/FavouriteButton';
import { useStudioActions } from './StudioActions';
import { SendToMenu } from './SendToMenu';

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface StudioToolPanelProps {
  tool: ToolItem;
  /** Only the visible tab owns the Ctrl+Enter shortcut. */
  active: boolean;
  /** Values sent in from another tool via the Tray. Each new `token` is applied once. */
  prefill?: { token: number; values: Record<string, any> };
  /** Called once the prefill has been applied, so the host can drop it (frees the bytes; reopening starts empty). */
  onPrefillApplied?: () => void;
}

/** One open tool inside the Studio: inputs on the left, result on the right. */
export function StudioToolPanel({ tool, active, prefill, onPrefillApplied }: StudioToolPanelProps) {
  const session = useToolSession(tool, { shortcut: active });
  const {
    showCurrencyPicker, resultRef, inputs, setInputs, setFieldErrors, output, setOutput,
    errorDetails, setErrorDetails, executing, executionTime, copied,
    handleCopy, handleDownload, handleReset
  } = session;

  // A prefill fills the target field(s), keeps the rest of the form, and drops the stale result.
  // On first mount this runs after the session's own initialisation, so the sent values win.
  const appliedPrefillToken = useRef<number | null>(null);
  useEffect(() => {
    if (!prefill || appliedPrefillToken.current === prefill.token) return;
    appliedPrefillToken.current = prefill.token;
    setInputs((prev) => ({ ...prev, ...prefill.values }));
    setOutput(null);
    setErrorDetails(null);
    setFieldErrors({});
    onPrefillApplied?.();
    // If this effect is torn down and re-run (React's dev double-run, a remount), the session's own
    // initialisation runs again and resets the form, so the prefill must be applied again too.
    return () => {
      appliedPrefillToken.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.token]);

  const hasResult = output !== null || errorDetails !== null;

  // What this result can offer the Tray / other tools. A Blob download is read into bytes first.
  const { addToTray, sendTo, tools } = useStudioActions();
  const [sendable, setSendable] = useState<TrayItem[]>([]);
  const [sentToTray, setSentToTray] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSendable([]); // never offer the previous result while the new one is being read
    (async () => {
      if (!output || errorDetails) {
        setSendable([]);
        return;
      }
      let result = output;
      const content = output?.download?.content;
      if (typeof Blob !== 'undefined' && content instanceof Blob) {
        result = { ...output, download: { ...output.download, content: new Uint8Array(await content.arrayBuffer()) } };
      } else if (content instanceof ArrayBuffer) {
        result = { ...output, download: { ...output.download, content: new Uint8Array(content) } };
      }
      if (!cancelled) {
        setSendable(resultToTrayItems(result, { toolTitle: tool.title, source: tool.title, now: Date.now(), newId }));
      }
    })().catch(() => {
      if (!cancelled) setSendable([]);
    });
    return () => {
      cancelled = true;
    };
  }, [output, errorDetails, tool.title]);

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
          {sentToTray ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Inbox className="h-3.5 w-3.5" aria-hidden="true" />}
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
          <ToolInputPane tool={tool} session={session} />
        </section>

        <section aria-label={`${tool.title} result`} className="min-h-0 rounded-2xl border-2 border-border-strong bg-surface p-4 lg:overflow-y-auto">
          {hasResult ? (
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
                {executing ? 'Working on it…' : 'Your result will appear here'}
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
