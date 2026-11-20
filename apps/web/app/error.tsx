'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, Home, ChevronDown, ChevronRight } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { logClientError } from '@/lib/logger';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  useEffect(() => {
    logClientError(error, { componentName: 'AppErrorBoundary' });
  }, [error]);

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-6">
        <BanaoBuzzLogo size="lg" showText={false} />
      </div>

      <div className="max-w-md w-full bg-surface rounded-xl border border-border-subtle p-6 shadow-sm text-left space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Notice
            </span>
            <h2 className="text-base font-bold text-text-primary mt-0.5">
              Something went wrong
            </h2>
            <p className="text-xs text-text-secondary mt-1 leading-relaxed">
              An unexpected error occurred while running this page. Your files and inputs were not uploaded.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
          <button
            onClick={() => reset()}
            className="flex-1 py-2 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="py-2 px-3 rounded-md bg-canvas border border-border-subtle hover:bg-surface text-text-secondary text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Collapsible Technical Accordion for DX */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
            className="text-[11px] text-text-muted hover:text-text-primary flex items-center gap-1 transition-colors cursor-pointer"
          >
            {showTechnicalDetails ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span>Diagnostic Details</span>
          </button>
          {showTechnicalDetails && (
            <div className="mt-2 p-3 rounded-lg bg-canvas text-text-secondary font-mono text-[11px] overflow-auto max-h-36 border border-border-subtle">
              <p className="text-rose-500 font-semibold mb-1">
                {error.name || 'Error'}: {error.message || 'Unknown Exception'}
              </p>
              {error.digest && (
                <p className="text-text-muted text-[10px]">Digest: {error.digest}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
