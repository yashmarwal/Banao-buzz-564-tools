'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Play, ShieldCheck, Globe, Zap, RotateCcw } from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { useToolSession } from '@/hooks/useToolSession';
import { ToolInputPane, getActionButtonLabel } from './tool/ToolInputPane';
import { ResultPanel } from './tool/ResultPanel';
import { CurrencySelect } from './CurrencySelect';
import { LiveToolSurface } from './tool/LiveToolSurface';
import { isLiveTool } from '@/lib/studio/liveTools';
import { getToolDefinition } from '@banao/tool-engines';
import { LivePreviewPanel } from './tool/LivePreviewPanel';

interface ToolRunnerProps {
  tool: ToolItem;
}

function FormToolRunner({ tool }: ToolRunnerProps) {
  // a live tool (a timer, a tester) works in place: no Run step, so no keyboard run either
  const live = isLiveTool(tool);
  // A game clock is used, not set up: the clock comes first and its time settings sit underneath.
  const clockFirst = live && tool.slug === 'chess-clock-multi-player-turn-timer';
  const session = useToolSession(tool, { shortcut: !live });
  const {
    showCurrencyPicker, resultRef, inputs, setInputs, output, setOutput,
    errorDetails, setErrorDetails, executing, progressText, executionTime, copied, awaitingFile,
    handleExecute, handleCopy, handleReset, handleDownload
  } = session;

  // A tool that can show its result as the person types (for example an invoice) shows it beside the form.
  const preview = !live && getToolDefinition(tool.slug)?.livePreview ? getToolDefinition(tool.slug)!.livePreview!(inputs) : null;

  // A tool that can say what its result will be shows that line before the run. It waits a moment after each change,
  // so a slider or a typed value does not start a new estimate on every key.
  const estimator = !live ? getToolDefinition(tool.slug)?.estimate : undefined;
  const uploaded = Array.isArray(inputs.__uploadedFiles) ? inputs.__uploadedFiles : [];
  const [estimate, setEstimate] = React.useState<{ text: string } | null>(null);
  React.useEffect(() => {
    if (!estimator || uploaded.length === 0) {
      setEstimate(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      estimator(inputs, { files: uploaded })
        .then((result) => { if (!cancelled) setEstimate(result); })
        .catch(() => { if (!cancelled) setEstimate(null); });
    }, 400);
    return () => { cancelled = true; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs.quality, inputs.format, inputs.__uploadedFiles]);

  return (
    <div className="w-full space-y-5">
      {/* Top Banner Card: Title + One-line Plain Explanation */}
      <div className="toon rounded-2xl bg-surface p-5 space-y-3 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                {tool.category}
              </span>
              {tool.isOnline ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  <Globe className="w-2.5 h-2.5" /> Online
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  <Zap className="w-2.5 h-2.5" /> 100% On Device
                </span>
              )}
            </div>
            <h1 className="font-display text-[27px] font-extrabold leading-tight tracking-[-0.02em] text-text-primary sm:text-[32px]">
              {tool.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showCurrencyPicker && <CurrencySelect />}
            <div className="flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-canvas px-3 py-2 text-[11px] font-bold text-text-secondary dark:border-black">
              {tool.isOnline ? (
                <>
                  <Globe className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>Requests are encrypted in transit</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Runs on your device — nothing is uploaded</span>
                </>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed pt-1">
          {tool.description}
        </p>
      </div>

      {/* Main Interactive Tool Card */}
      <div className={`toon rounded-2xl bg-surface p-4 sm:p-6 ${clockFirst ? 'flex flex-col gap-6' : 'space-y-6'}`}>
        {preview ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
            <div className="min-w-0">
              <ToolInputPane tool={tool} session={session} hideActions={live} estimateLine={estimate?.text} />
            </div>
            <LivePreviewPanel view={preview} toolTitle={tool.title} onCreate={handleExecute} executing={executing} />
          </div>
        ) : (
          <ToolInputPane tool={tool} session={session} hideActions={live} estimateLine={estimate?.text} />
        )}

        {live ? <div className={clockFirst ? 'order-first' : ''}><LiveToolSurface tool={tool} inputs={inputs} /></div> : (
        /* Output Presentation Box */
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
          onLoadSample={(sample) => {
            setInputs(prev => ({ ...prev, ...sample }));
            setErrorDetails(null);
            setOutput(null);
          }}
        />
        )}
      </div>

      {/* Sticky Bottom Run Bar on Mobile Devices */}
      {!live && <div role="toolbar" aria-label="Tool actions" className="sm:hidden fixed bottom-0 left-0 right-0 p-3 bg-canvas border-t-2 border-pop-ink z-30 flex items-center gap-2 pb-safe dark:border-black">
        <button
          type="button"
          onClick={handleReset}
          className="p-3 rounded-xl border-2 border-pop-ink bg-surface text-text-secondary shadow-toon-sm dark:border-black"
          aria-label="Reset tool inputs"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        <button
          type="button"
          data-testid="run-tool"
          onClick={handleExecute}
          disabled={executing || Boolean(inputs.__reading) || awaitingFile}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-accent px-4 py-3 font-display text-sm font-extrabold text-white shadow-toon-sm transition-colors hover:bg-accent-hover disabled:opacity-50 dark:border-black"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>{inputs.__reading ? 'Reading file…' : awaitingFile ? 'Choose a file first' : getActionButtonLabel(tool, executing, progressText)}</span>
        </button>
      </div>}
    </div>
  );
}

// The editor is a full canvas, not a form, and it is heavy (PDF reader and writer), so it loads only on its own page.
const PdfEditor = dynamic(() => import('./pdf-editor/PdfEditor').then((m) => m.PdfEditor), {
  ssr: false,
  loading: () => <div className="skeleton h-96 w-full rounded-2xl" role="status" aria-label="Loading the PDF editor" />
});

export function ToolRunner({ tool }: ToolRunnerProps) {
  if (tool.slug !== 'pdf-editor') return <FormToolRunner tool={tool} />;
  // compact: the page being edited should start near the top of the screen, not below the fold
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">{tool.category}</span>
          <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-text-primary sm:text-[28px]">{tool.title}</h1>
        </div>
        <div className="flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-canvas px-3 py-2 text-[11px] font-bold text-text-secondary dark:border-black">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>Runs on your device. Nothing is uploaded.</span>
        </div>
      </div>
      <PdfEditor />
    </div>
  );
}
