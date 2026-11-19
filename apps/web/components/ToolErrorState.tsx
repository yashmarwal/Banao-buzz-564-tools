'use client';

import React, { useState } from 'react';
import { AlertCircle, RotateCcw, Sparkles, ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';
import { ToolErrorDetails } from '@banao/shared-types';

interface ToolErrorStateProps {
  error: ToolErrorDetails;
  onLoadSample?: (sampleInputs: Record<string, any>) => void;
  onReset?: () => void;
  toolName?: string;
}

export function ToolErrorState({
  error,
  onLoadSample,
  onReset,
  toolName
}: ToolErrorStateProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyDiagnostics = () => {
    const diag = {
      code: error.code,
      category: error.category,
      title: error.title,
      rawError: error.rawError,
      timestamp: new Date().toISOString()
    };
    navigator.clipboard.writeText(JSON.stringify(diag, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      data-testid="tool-error-state"
      data-error-code={error.code}
      data-error-category={error.category}
      data-ax-status="error"
      className="p-5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#13161C] shadow-sm space-y-4 transition-all"
    >
      {/* Header with Categorized Badge */}
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
              {error.category.replace('_', ' ')}
            </span>
            <span className="text-[10px] font-mono text-[#9CA3AF]">
              {error.code}
            </span>
          </div>
          <h4 className="text-sm font-semibold text-[#111827] dark:text-white leading-tight">
            {error.title}
          </h4>
          <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] mt-1 leading-relaxed">
            {error.message}
          </p>
        </div>
      </div>

      {/* Helpful Guidance Hint */}
      {error.suggestion && (
        <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs text-[#4B5563] dark:text-[#CBD5E1] flex items-start gap-2">
          <span className="font-semibold text-[#0F62FE] dark:text-[#3B82F6] shrink-0 font-mono text-[11px]">HINT:</span>
          <span>{error.suggestion}</span>
        </div>
      )}

      {/* Action Recovery Toolbar */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F1F3F7] dark:border-[#232834]">
        {error.sampleInputs && onLoadSample && (
          <button
            type="button"
            data-testid="btn-load-sample"
            onClick={() => onLoadSample(error.sampleInputs!)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Load Verified Sample</span>
          </button>
        )}

        {onReset && (
          <button
            type="button"
            data-testid="btn-reset-inputs"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:bg-gray-50 dark:hover:bg-[#232834] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>Reset Inputs</span>
          </button>
        )}

        {/* Collapsible Technical Diagnostics */}
        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className="ml-auto inline-flex items-center gap-1 text-[11px] font-mono text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white transition-colors cursor-pointer"
        >
          {showDetails ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          <span>{showDetails ? 'Hide Diagnostics' : 'Inspect Diagnostics'}</span>
        </button>
      </div>

      {/* Accordion Content for DX/AX */}
      {showDetails && (
        <div
          data-testid="error-diagnostics"
          className="p-3 rounded-lg bg-[#111827] text-gray-200 text-xs font-mono space-y-2 border border-gray-800"
        >
          <div className="flex items-center justify-between text-[10px] text-gray-400 border-b border-gray-800 pb-1.5">
            <span>DIAGNOSTIC REPORT</span>
            <button
              type="button"
              onClick={handleCopyDiagnostics}
              className="inline-flex items-center gap-1 text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-[11px] text-rose-300 break-all leading-normal">
            {error.rawError || error.message}
          </p>
        </div>
      )}
    </div>
  );
}
