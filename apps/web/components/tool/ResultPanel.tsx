'use client';

import React from 'react';
import { Copy, Download, CheckCircle2 } from 'lucide-react';
import { canCopyResult } from '@/lib/tool/session';
import { AnimatedCheck } from '@/components/motion/AnimatedCheck';
import type { ToolItem, ToolErrorDetails } from '@banao/shared-types';
import { parseToolError } from '@banao/tool-engines';
import { ToolErrorState } from '../ToolErrorState';
import { ResultViewRenderer } from '../surfaces/ResultViewRenderer';
import { UniversalHumanResultViewer } from '../surfaces/InteractiveToolViewers';

interface ResultPanelProps {
  tool: ToolItem;
  inputs: Record<string, any>;
  output: any;
  errorDetails: ToolErrorDetails | null;
  executionTime: number | null;
  copied: boolean;
  resultRef: React.RefObject<HTMLDivElement | null>;
  onCopy: () => void;
  onDownload: () => void;
  onReset: () => void;
  onLoadSample: (sample: Record<string, any>) => void;
  /** Extra buttons a host surface adds beside Copy/Download (e.g. the Studio's Send to). */
  extraActions?: React.ReactNode;
  /** Hide Copy/Download/extra buttons from the header so a host (the phone Studio) can show larger ones. */
  hideActions?: boolean;
}

/** The result card shared by every surface: headline/table/preview, errors, Copy and Download. */
export function ResultPanel({
  tool, inputs, output, errorDetails, executionTime, copied, resultRef,
  onCopy, onDownload, onReset, onLoadSample, extraActions, hideActions = false
}: ResultPanelProps) {
  if (output === null && errorDetails === null) return null;

  // Copy and Download belong to a result. Over an explained failure they would offer nothing real (or the error text as a "file").
  const succeeded = output !== null && !errorDetails && !(typeof output === 'object' && output?.error);

  return (
      <div
        ref={resultRef}
        tabIndex={-1}
        aria-live="polite"
        className={`rise-in space-y-4 ${hideActions ? '' : 'pt-6 border-t border-border-subtle'} focus:outline-none`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-text-primary">
              Result
            </h3>
            {executionTime !== null && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Calculated</span>
              </span>
            )}
          </div>

          {!hideActions && succeeded && (
          <div className="flex flex-wrap items-center gap-2">
            {canCopyResult(output) && (
              <button
                onClick={onCopy}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface px-3 text-[12px] font-bold text-text-primary shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black"
              >
                {copied ? <AnimatedCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}

            <button
              onClick={onDownload}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-3 text-[12px] font-extrabold text-pop-ink shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            {extraActions}
          </div>
          )}
        </div>

        {errorDetails ? (
          <ToolErrorState
            error={errorDetails}
            onLoadSample={onLoadSample}
            onReset={onReset}
            toolName={tool.title}
          />
        ) : typeof output === 'object' && output?.error ? (
          <ToolErrorState
            error={parseToolError(output.error, tool, inputs)}
            onLoadSample={onLoadSample}
            onReset={onReset}
            toolName={tool.title}
          />
        ) : output && typeof output === 'object' && ('headline' in output || 'customViewer' in output) ? (
          <ResultViewRenderer view={output} toolTitle={tool.title} />
        ) : (
          <UniversalHumanResultViewer tool={tool} output={output} />
        )}
      </div>
  );
}
