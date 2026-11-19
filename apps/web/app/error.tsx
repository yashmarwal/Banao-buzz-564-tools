'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, Home, ChevronDown, ChevronRight } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-6">
        <BanaoBuzzLogo size="lg" showText={false} />
      </div>

      <div className="max-w-md w-full bg-white rounded-xl border border-[#E2E5EB] p-6 shadow-enterprise text-left space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0 text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-rose-600">
              Workspace Notice
            </span>
            <h2 className="text-base font-bold text-[#111827] mt-0.5">
              Unexpected Execution Interruption
            </h2>
            <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
              The client workspace encountered a temporary state anomaly. All your local settings and zero-retention data remain safely stored in memory.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[#F1F3F7]">
          <button
            onClick={() => reset()}
            className="flex-1 py-2 px-3 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Workspace</span>
          </button>
          <Link
            href="/"
            className="py-2 px-3 rounded-md bg-white border border-[#E2E5EB] hover:bg-gray-50 text-[#4B5563] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Suite Home</span>
          </Link>
        </div>

        {/* Collapsible Technical Accordion for DX/AX */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
            className="text-[11px] font-mono text-[#6B7280] hover:text-[#111827] flex items-center gap-1 transition-colors cursor-pointer"
          >
            {showTechnicalDetails ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span>Diagnostic Details</span>
          </button>
          {showTechnicalDetails && (
            <div className="mt-2 p-3 rounded-lg bg-[#111827] text-gray-300 font-mono text-[11px] overflow-auto max-h-36 border border-gray-800">
              <p className="text-rose-400 font-semibold mb-1">
                {error.name || 'Error'}: {error.message || 'Unknown Exception'}
              </p>
              {error.digest && (
                <p className="text-gray-400 text-[10px]">Digest: {error.digest}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
