'use client';

import React, { useState } from 'react';
import { AlertCircle, RotateCcw, RefreshCw, Home, ChevronDown, ChevronRight } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showDetails, setShowDetails] = useState(false);

  const handleHardPurge = async () => {
    try {
      if (typeof window !== 'undefined') {
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const reg of registrations) {
            await reg.unregister();
          }
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = '/?purge=' + Date.now();
      }
    } catch {
      window.location.reload();
    }
  };

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col items-center justify-center p-6 text-center font-sans antialiased">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0B0D11] flex items-center justify-center text-white font-mono font-bold text-sm shadow-sm border border-[#232834]">
            BB
          </div>
          <div className="text-left">
            <span className="text-xs font-bold tracking-tight text-[#111827] block">BANAO BUZZ</span>
            <span className="text-[10px] font-mono tracking-wider text-[#6B7280] block">GLOBAL SUITE RECOVERY</span>
          </div>
        </div>

        <div className="max-w-md w-full bg-white rounded-xl border border-[#E2E5EB] p-6 shadow-sm text-left space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0 text-rose-600">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-rose-100 text-rose-800 border border-rose-200">
                System Boundary Protected
              </span>
              <h2 className="text-base font-bold text-[#111827] mt-1.5">
                Root Execution Halted
              </h2>
              <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                The global suite application encountered an unhandled hydration or chunk mismatch. No user data was transferred.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F1F3F7]">
            <button
              onClick={() => reset()}
              className="py-2.5 px-3 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Render</span>
            </button>
            <button
              onClick={handleHardPurge}
              className="py-2.5 px-3 rounded-md bg-[#F8F9FA] hover:bg-[#EEF1F6] text-[#111827] border border-[#E2E5EB] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#0F62FE]" />
              <span>Purge & Reload</span>
            </button>
          </div>

          <div className="pt-1 flex items-center justify-between text-[11px] text-[#6B7280]">
            <a href="/" className="text-[#0F62FE] hover:underline flex items-center gap-1 font-medium">
              <Home className="w-3 h-3" />
              <span>Back to Home</span>
            </a>
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="hover:text-[#111827] flex items-center gap-1 cursor-pointer"
            >
              {showDetails ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              <span>Technical Diagnostics</span>
            </button>
          </div>

          {showDetails && (
            <div className="mt-2 p-3 rounded-lg bg-[#0B0D11] text-gray-200 font-mono text-[11px] border border-gray-800">
              <p className="text-rose-400 font-semibold mb-1">
                {error.name || 'Error'}: {error.message || 'Unknown Exception'}
              </p>
              {error.digest && (
                <p className="text-gray-400 text-[10px]">Digest: {error.digest}</p>
              )}
            </div>
          )}
        </div>
      </body>
    </html>
  );
}
