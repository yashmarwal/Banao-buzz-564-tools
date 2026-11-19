import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-12 h-12 rounded-md bg-[#ff4400] flex items-center justify-center text-white font-bold text-base mb-4">
        404
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">Page Not Found</h1>
      <p className="text-xs text-zinc-400 max-w-sm mb-6">
        The tool or page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-md bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs text-white transition-colors"
      >
        Return to All 584 Tools
      </Link>
    </div>
  );
}
