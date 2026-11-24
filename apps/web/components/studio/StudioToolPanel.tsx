'use client';

import React from 'react';
import { ShieldCheck, Globe } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { useToolSession } from '@/hooks/useToolSession';
import { ToolInputPane, getActionButtonLabel } from '@/components/tool/ToolInputPane';
import { ResultPanel } from '@/components/tool/ResultPanel';
import { CurrencySelect } from '@/components/CurrencySelect';
import { FavouriteButton } from '@/app/tool/[slug]/FavouriteButton';

interface StudioToolPanelProps {
  tool: ToolItem;
  /** Only the visible tab owns the Ctrl+Enter shortcut. */
  active: boolean;
}

/** One open tool inside the Studio: inputs on the left, result on the right. */
export function StudioToolPanel({ tool, active }: StudioToolPanelProps) {
  const session = useToolSession(tool, { shortcut: active });
  const {
    showCurrencyPicker, resultRef, inputs, setInputs, output, setOutput,
    errorDetails, setErrorDetails, executing, executionTime, copied,
    handleCopy, handleDownload, handleReset
  } = session;

  const hasResult = output !== null || errorDetails !== null;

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
          <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-border-strong bg-canvas px-2.5 py-1.5 text-[11px] font-bold text-text-secondary">
            {tool.isOnline ? (
              <>
                <Globe className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" /> Encrypted in transit
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Runs on your device
              </>
            )}
          </span>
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
