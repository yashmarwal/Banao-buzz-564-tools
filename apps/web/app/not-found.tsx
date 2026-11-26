import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Search, Calculator, FileText, Image as ImageIcon, QrCode, ArrowRight, Home, KeyRound } from 'lucide-react';

const SUGGESTED_TOOLS = [
  {
    title: 'Mortgage & Loan Calculator',
    slug: 'mortgage-amortization-calculator',
    description: 'Calculate monthly payments and full amortization schedules offline.',
    category: 'Calculator',
    icon: Calculator
  },
  {
    title: 'PDF Merger',
    slug: 'pdf-merger',
    description: 'Combine multiple PDF documents client-side with zero uploads.',
    category: 'PDF',
    icon: FileText
  },
  {
    title: 'Image Compressor',
    slug: 'image-compressor',
    description: 'Compress and resize photos in your browser without quality loss.',
    category: 'Image',
    icon: ImageIcon
  },
  {
    title: 'QR Code Generator',
    slug: 'qr-code-generator',
    description: 'Generate high-resolution PNG and SVG QR codes instantly.',
    category: 'Converter',
    icon: QrCode
  },
  {
    title: 'Miles ↔ Kilometers Converter',
    slug: 'miles-kilometers-converter',
    description: 'Convert road and running distances between miles and kilometers.',
    category: 'Converter',
    icon: Calculator
  },
  {
    title: 'Strong Password Generator',
    slug: 'strong-password-generator',
    description: 'Generate secure, cryptographically random passwords offline.',
    category: 'Professional',
    icon: KeyRound
  }
];

export default function NotFound() {
  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans selection:bg-accent selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center">
        {/* Error Code Tag */}
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-xs font-mono font-bold mb-4">
          404 — Page Not Found
        </span>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-text-primary text-center tracking-tight mb-3">
          We couldn&apos;t find that tool
        </h1>

        <p className="text-sm text-text-secondary text-center max-w-md mb-8 leading-relaxed">
          The tool or page you are looking for may have been renamed or moved. Try searching or check one of our popular free utilities below.
        </p>

        {/* Quick Return Action */}
        <div className="flex items-center gap-3 mb-12">
          <Link
            href="/"
            className="py-2.5 px-5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors shadow-sm"
          >
            <Home className="w-4 h-4" />
            <span>Browse All Tools</span>
          </Link>
        </div>

        {/* Suggested Tools Section */}
        <div className="w-full bg-surface border border-border-subtle rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-bold text-text-primary">Suggested Utilities</h2>
              <p className="text-xs text-text-secondary mt-0.5">Popular tools you might be looking for</p>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-accent hover:underline flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SUGGESTED_TOOLS.map((tool) => {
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
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-sm font-bold text-text-primary group-hover:text-accent transition-colors truncate">
                        {tool.title}
                      </h3>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-text-muted shrink-0">
                        {tool.category}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed line-clamp-2">
                      {tool.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
