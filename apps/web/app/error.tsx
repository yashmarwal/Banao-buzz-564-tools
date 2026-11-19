'use client';

import React from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
      <p className="text-xs text-zinc-400 max-w-sm mb-4 font-mono">
        {error.message || 'An unexpected runtime error occurred.'}
      </p>
      <button
        onClick={() => reset()}
        className="px-4 py-2 rounded-md bg-[#ff4400] text-xs font-semibold text-white hover:bg-[#ff5511] transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
