import React from 'react';
import Link from 'next/link';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4">
        <BanaoBuzzLogo size="lg" showText={false} />
      </div>
      <span className="font-mono text-xs uppercase tracking-wider text-[#6B7280] mb-2">Error 404</span>
      <h1 className="text-2xl font-bold text-[#111827] mb-2">Utility Not Found</h1>
      <p className="text-xs text-[#4B5563] max-w-sm mb-6">
        The tool or page you are looking for does not exist in the active 584-tool registry or has been moved.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-xs font-semibold text-white transition-colors shadow-sm"
      >
        Return to Enterprise Suite
      </Link>
    </div>
  );
}
