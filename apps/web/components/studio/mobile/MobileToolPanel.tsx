'use client';

import React, { useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { Copy, Download, Play, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { useToolSession } from '@/hooks/useToolSession';
import { useToolPrefill } from '@/hooks/useToolPrefill';
import { newId, useSendableItems } from '@/hooks/useSendableItems';
import { ToolInputPane, getActionButtonLabel } from '@/components/tool/ToolInputPane';
import { ResultPanel } from '@/components/tool/ResultPanel';
import { CurrencySelect } from '@/components/CurrencySelect';
import { AnimatedCheck } from '@/components/motion/AnimatedCheck';
import { canCopyResult } from '@/lib/tool/session';
import { nextViewAfterRun, type MobileView } from '@/lib/studio/mobileView';
import { attentionPreview, recentPreview, type RecentPreview } from '@/lib/studio/phoneNav';
import { isLiveTool } from '@/lib/studio/liveTools';
import { LiveToolSurface } from '@/components/tool/LiveToolSurface';
import type { ResultView } from '@banao/tool-engines';
import { SPRING } from '@/lib/motion';
import { useStudioActions } from '@/components/studio/StudioActions';
import { SendSheet } from './SendSheet';
import { usePhoneRuntime } from './PhoneRuntime';

interface MobileToolPanelProps {
  tool: ToolItem;
  /** Only the visible tab owns the Ctrl+Enter shortcut (keyboards exist on phones too). */
  active: boolean;
  prefill?: { token: number; values: Record<string, any> };
  onPrefillApplied?: () => void;
  /** Which open app this is: how it reports to Recents and claims Back. */
  tabId: string;
}

const barButton =
  'flex h-14 min-w-0 items-center justify-center gap-1.5 rounded-2xl px-1 border-2 border-pop-ink text-[14px] font-extrabold active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black';

/**
 * One open tool on a phone: a light Inputs | Result switch, one scrolling pane, and a bar that always sits
 * within thumb reach (menu button, then the main action). Same session, form and result components as desktop.
 */
export function MobileToolPanel({ tool, active, prefill, onPrefillApplied, tabId: appId }: MobileToolPanelProps) {
  // A live tool (a timer, a tester) works in place: no tabs, no Run bar, no result page.
  const live = isLiveTool(tool);
  const session = useToolSession(tool, { shortcut: active && !live, scrollToResult: false });
  const {
    showCurrencyPicker, resultRef, inputs, setInputs, fieldErrors, output, setOutput,
    errorDetails, setErrorDetails, executing, progressText, executionTime, copied, awaitingFile,
    handleExecute, handleCopy, handleDownload, handleReset
  } = session;

  useToolPrefill(session, prefill, onPrefillApplied);

  const { addToTray, sendTo, tools } = useStudioActions();
  const sendable = useSendableItems(tool, output, errorDetails);
  const [view, setView] = useState<MobileView>('input');
  const [sendOpen, setSendOpen] = useState(false);
  const [runKey, setRunKey] = useState(0); // changes every time a result arrives, so the result card animates in again
  const scrollRef = useRef<HTMLDivElement>(null);
  const runtime = usePhoneRuntime();
  const viewRef = useRef<MobileView>('input');
  // what a live tool currently shows, for its Recents card
  const [liveView, setLiveView] = useState<ResultView | null>(null);
  viewRef.current = view;

  const hasResult = output !== null || errorDetails !== null;
  const succeeded = output !== null && !errorDetails && !(typeof output === 'object' && output?.error);
  const copyable = succeeded && canCopyResult(output);

  // Where to look: a result (or an explained failure) jumps to Result; a mistake in one field stays on the form.
  useEffect(() => {
    if (output === null && errorDetails === null) {
      setView('input');
      return;
    }
    setRunKey((k) => k + 1);
    setView(
      nextViewAfterRun({
        hadOutput: output !== null && !errorDetails,
        hadError: errorDetails !== null,
        hasFieldErrors: Object.keys(fieldErrors).length > 0
      })
    );
    // fieldErrors is read at the moment a result arrives (the engine sets both together)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [output, errorDetails]);

  // Tell Recents what this app has to show.
  useEffect(() => {
    const preview: RecentPreview | null = live
      ? recentPreview(liveView)
      : errorDetails ? attentionPreview() : recentPreview(output);
    runtime.setStatus(appId, preview);
  }, [runtime, appId, live, liveView, output, errorDetails]);

  // Back from a Result goes to the Inputs first; only then does the phone go Home.
  useEffect(() => {
    runtime.registerBack(appId, () => {
      if (viewRef.current !== 'result') return false;
      setView('input');
      return true;
    });
    return () => runtime.registerBack(appId, null);
  }, [runtime, appId]);

  // A new view starts at the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [view]);

  const keepInTray = () => addToTray(sendable.map((item) => ({ ...item, id: newId(), createdAt: Date.now() })));
  const busy = executing || Boolean(inputs.__reading) || awaitingFile;
  const runLabel = inputs.__reading ? 'Reading file…' : awaitingFile ? 'Choose a file first' : getActionButtonLabel(tool, executing, progressText);

  const tabId = (v: MobileView) => `m-${tool.slug}-${v}`;
  const showActions = view === 'result' && succeeded;

  if (live) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pb-4 pt-3">
          <div className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
            <ToolInputPane tool={tool} session={session} hideActions />
          </div>
          <div className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
            <LiveToolSurface tool={tool} inputs={inputs} onView={setLiveView} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div role="tablist" aria-label={`${tool.title} view`} className="mx-3 mb-2 mt-2.5 grid shrink-0 grid-cols-2 rounded-full border-2 border-border-strong bg-surface p-1">
        {(['input', 'result'] as const).map((v) => {
          const selected = view === v;
          return (
            <button
              key={v}
              type="button"
              role="tab"
              id={tabId(v)}
              aria-selected={selected}
              aria-controls={`${tabId(v)}-panel`}
              onClick={() => setView(v)}
              className={`relative min-h-11 rounded-full text-[14px] font-extrabold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                selected ? 'text-pop-ink' : 'text-text-secondary'
              }`}
            >
              {selected && (
                <m.span
                  layoutId={`segment-${tool.slug}`}
                  transition={SPRING.soft}
                  className="absolute inset-0 rounded-full border-2 border-pop-ink bg-pop-sun dark:border-black"
                  aria-hidden="true"
                />
              )}
              <span className="relative">
                {v === 'input' ? 'Inputs' : 'Result'}
                {v === 'result' && hasResult && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-accent align-middle" role="img" aria-label="ready" />}
              </span>
            </button>
          );
        })}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
        <div role="tabpanel" id={`${tabId('input')}-panel`} aria-labelledby={tabId('input')} hidden={view !== 'input'} className="view-in space-y-3">
          {showCurrencyPicker && (
            <div className="flex justify-end">
              <CurrencySelect />
            </div>
          )}
          <div className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
            <ToolInputPane tool={tool} session={session} hideActions />
          </div>
          <p className="flex items-center gap-1.5 px-1 text-[12px] font-semibold text-text-muted">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            {tool.isOnline ? 'Encrypted in transit · nothing is kept' : 'Runs on your device · your files are not uploaded'}
          </p>
        </div>

        <div role="tabpanel" id={`${tabId('result')}-panel`} aria-labelledby={tabId('result')} hidden={view !== 'result'} className="view-in">
          {hasResult ? (
            <div key={runKey} className="rise-in rounded-2xl border-2 border-border-strong bg-surface p-3.5">
              <ResultPanel
                tool={tool}
                inputs={inputs}
                output={output}
                errorDetails={errorDetails}
                executionTime={executionTime}
                copied={copied}
                resultRef={resultRef}
                hideActions
                onCopy={handleCopy}
                onDownload={handleDownload}
                onReset={handleReset}
                onLoadSample={(sample) => {
                  setInputs((prev) => ({ ...prev, ...sample }));
                  setErrorDetails(null);
                  setOutput(null);
                }}
              />
            </div>
          ) : (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-1 px-6 text-center">
              <p className="font-display text-[17px] font-extrabold text-text-primary">
                {executing ? (progressText || 'Working on it…') : 'Your result will appear here'}
              </p>
              <p className="text-[13px] font-semibold leading-relaxed text-text-muted">
                Fill in the fields, then tap {getActionButtonLabel(tool, false)}.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t-2 border-pop-ink bg-canvas p-2.5 dark:border-black">
        {showActions ? (
          <div className={`grid min-w-0 flex-1 gap-2 ${copyable ? 'grid-cols-[1fr_1.5fr_1fr]' : 'grid-cols-2'}`}>
            {copyable && (
              <button type="button" onClick={handleCopy} className={`${barButton} bg-surface text-text-primary active:bg-canvas`}>
                {copied ? <AnimatedCheck className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 max-[359px]:hidden" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
            <button type="button" onClick={handleDownload} className={`${barButton} bg-pop-sun text-pop-ink`}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download
            </button>
            <button
              type="button"
              onClick={() => setSendOpen(true)}
              disabled={sendable.length === 0}
              aria-haspopup="dialog"
              className={`${barButton} bg-surface text-text-primary active:bg-canvas disabled:opacity-50`}
            >
              <Send className="h-4 w-4 max-[359px]:hidden" aria-hidden="true" />
              Send
            </button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 gap-2">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset"
              title="Reset"
              className={`${barButton} w-14 shrink-0 bg-surface text-text-secondary active:bg-canvas`}
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              data-testid="run-tool"
              type="button"
              onClick={handleExecute}
              disabled={busy}
              className={`${barButton} toon-press min-w-0 flex-1 bg-accent px-4 font-display text-white shadow-toon-sm disabled:opacity-60 ${executing ? 'btn-working' : ''}`}
            >
              <Play className="h-4 w-4 shrink-0 fill-white" aria-hidden="true" />
              <span className="truncate">{runLabel}</span>
            </button>
          </div>
        )}
      </div>

      <SendSheet
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        items={sendable}
        tools={tools}
        excludeSlug={tool.slug}
        onKeep={keepInTray}
        onPick={(item, slug) => sendTo({ ...item, id: newId() }, slug)}
      />
    </div>
  );
}
