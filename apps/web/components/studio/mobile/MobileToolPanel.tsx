'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Play, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { useToolSession } from '@/hooks/useToolSession';
import { useToolPrefill } from '@/hooks/useToolPrefill';
import { newId, useSendableItems } from '@/hooks/useSendableItems';
import { ToolInputPane, getActionButtonLabel } from '@/components/tool/ToolInputPane';
import { ResultPanel } from '@/components/tool/ResultPanel';
import { CurrencySelect } from '@/components/CurrencySelect';
import { nextViewAfterRun, type MobileView } from '@/lib/studio/mobileView';
import { useStudioActions } from '@/components/studio/StudioActions';
import { SendSheet } from './SendSheet';

interface MobileToolPanelProps {
  tool: ToolItem;
  /** Only the visible tab owns the Ctrl+Enter shortcut (keyboards exist on phones too). */
  active: boolean;
  prefill?: { token: number; values: Record<string, any> };
  onPrefillApplied?: () => void;
}

const barButton =
  'flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-pop-ink text-[14px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black';

/**
 * One open tool on a phone: a segmented Inputs | Result switch, one scrolling pane, and a bar that always
 * sits within thumb reach. It runs on the same session, form and result components as the desktop.
 */
export function MobileToolPanel({ tool, active, prefill, onPrefillApplied }: MobileToolPanelProps) {
  const session = useToolSession(tool, { shortcut: active, scrollToResult: false });
  const {
    showCurrencyPicker, resultRef, inputs, setInputs, fieldErrors, output, setOutput,
    errorDetails, setErrorDetails, executing, executionTime, copied,
    handleExecute, handleCopy, handleDownload, handleReset
  } = session;

  useToolPrefill(session, prefill, onPrefillApplied);

  const { addToTray, sendTo, tools } = useStudioActions();
  const sendable = useSendableItems(tool, output, errorDetails);
  const [view, setView] = useState<MobileView>('input');
  const [sendOpen, setSendOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const hasResult = output !== null || errorDetails !== null;
  const succeeded = output !== null && !errorDetails && !(typeof output === 'object' && output?.error);

  // Where to look: a result (or an explained failure) jumps to Result; a mistake in one field stays on the form.
  useEffect(() => {
    if (output === null && errorDetails === null) {
      setView('input');
      return;
    }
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

  // A new view starts at the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [view]);

  const keepInTray = () => addToTray(sendable.map((item) => ({ ...item, id: newId(), createdAt: Date.now() })));
  const busy = executing || Boolean(inputs.__reading);
  const runLabel = inputs.__reading ? 'Reading file…' : getActionButtonLabel(tool, executing);

  const tabId = (v: MobileView) => `m-${tool.slug}-${v}`;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div role="tablist" aria-label={`${tool.title} view`} className="grid shrink-0 grid-cols-2 gap-2 px-3 pb-2 pt-3">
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
              className={`relative min-h-11 rounded-xl border-2 text-[14px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                selected ? 'border-pop-ink bg-pop-sun text-pop-ink shadow-toon-sm dark:border-black' : 'border-border-strong bg-surface text-text-secondary'
              }`}
            >
              {v === 'input' ? 'Inputs' : 'Result'}
              {v === 'result' && hasResult && (
                <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-accent align-middle" role="img" aria-label="ready" />
              )}
            </button>
          );
        })}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
        <div role="tabpanel" id={`${tabId('input')}-panel`} aria-labelledby={tabId('input')} hidden={view !== 'input'} className="space-y-3">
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

        <div role="tabpanel" id={`${tabId('result')}-panel`} aria-labelledby={tabId('result')} hidden={view !== 'result'}>
          {hasResult ? (
            <div className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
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
                {executing ? 'Working on it…' : 'Your result will appear here'}
              </p>
              <p className="text-[13px] font-semibold leading-relaxed text-text-muted">
                Fill in the fields, then tap {getActionButtonLabel(tool, false)}.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t-2 border-pop-ink bg-canvas p-2.5 dark:border-black">
        {view === 'result' && succeeded ? (
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={handleCopy} className={`${barButton} bg-surface text-text-primary active:bg-canvas`}>
              {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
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
              <Send className="h-4 w-4" aria-hidden="true" />
              Send
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className={`${barButton} min-w-[92px] bg-surface px-3 text-text-secondary active:bg-canvas`}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleExecute}
              disabled={busy}
              className={`${barButton} toon-press flex-1 bg-accent px-4 font-display text-white shadow-toon-sm disabled:opacity-50`}
            >
              <Play className="h-4 w-4 fill-white" aria-hidden="true" />
              {runLabel}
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
