'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, Calculator, FileText, Image as ImageIcon, QrCode, ArrowRight, RefreshCw } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const CACHED_OFFLINE_TOOLS = [
  {
    title: 'Mortgage & Loan Calculator',
    slug: 'mortgage-amortization-calculator',
    description: 'Calculate loan payments, interest, and full amortization schedules offline.',
    icon: Calculator
  },
  {
    title: 'Miles ↔ Kilometers Converter',
    slug: 'miles-kilometers-converter',
    description: 'Convert road and running distances between miles and kilometers offline.',
    icon: RefreshCw
  },
  {
    title: 'QR Code Generator',
    slug: 'qr-code-generator',
    description: 'Generate high-resolution SVG and PNG QR codes in browser memory.',
    icon: QrCode
  },
  {
    title: 'Percentage Calculator',
    slug: 'percentage-calculator',
    description: 'Calculate percentage change, increases, discounts, and ratios instantly.',
    icon: Calculator
  },
  {
    title: 'PDF Merger',
    slug: 'pdf-merger',
    description: 'Combine and organize PDF documents directly on your device.',
    icon: FileText
  },
  {
    title: 'Image Compressor',
    slug: 'image-compressor',
    description: 'Compress and resize photos locally without uploading to any server.',
    icon: ImageIcon
  }
];

export default function OfflineFallbackPage() {
  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans selection:bg-accent selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center">
        {/* Offline Status Badge */}
        <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-6 shadow-sm">
          <WifiOff className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-xs font-semibold mb-3">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          Offline Mode Active
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary text-center tracking-tight mb-3">
          You are currently offline
        </h1>

        <p className="text-sm text-text-secondary text-center max-w-lg mb-8 leading-relaxed">
          Because Banao Buzz is a Progressive Web App (PWA) with zero server uploads, any tools you previously visited remain <strong>100% functional</strong> without an internet connection.
        </p>

        {/* Offline-Ready Tools Grid */}
        <div className="w-full bg-surface border border-border-subtle rounded-2xl p-6 sm:p-8 shadow-xs mb-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-text-muted mb-4">
            Precached Offline Utilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CACHED_OFFLINE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.slug}
                  href={`/tool/${tool.slug}`}
                  className="group p-4 rounded-xl border border-border-subtle bg-canvas hover:bg-surface hover:border-accent/40 transition-colors flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-lg bg-surface group-hover:bg-accent/10 border border-border-subtle group-hover:border-accent/20 flex items-center justify-center shrink-0 text-text-secondary group-hover:text-accent transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-text-primary group-hover:text-accent transition-colors flex items-center justify-between">
                      <span className="truncate">{tool.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-[opacity,transform] shrink-0 ml-1" />
                    </h3>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed line-clamp-2">
                      {tool.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Connection Action */}
        <button
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.location.reload();
            }
          }}
          className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Check Connection & Reload</span>
        </button>
      </main>

      <Footer />
    </div>
  );
}
