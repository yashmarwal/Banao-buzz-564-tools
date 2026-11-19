'use client';

import React from 'react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4">
        <BanaoBuzzLogo size="lg" showText={false} />
      </div>
      <span className="font-mono text-xs uppercase tracking-wider text-red-600 mb-2">Runtime Exception</span>
      <h2 className="text-xl font-bold text-[#111827] mb-2">Something went wrong</h2>
      <p className="text-xs text-[#4B5563] max-w-sm mb-4 font-mono bg-white p-3 rounded-lg border border-[#E2E5EB]">
        {error.message || 'An unexpected client execution error occurred.'}
      </p>
      <button
        onClick={() => reset()}
        className="px-4 py-2 rounded-md bg-[#0F62FE] text-xs font-semibold text-white hover:bg-[#0043CE] transition-colors shadow-sm"
      >
        Retry Execution
      </button>
    </div>
  );
}
