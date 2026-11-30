'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, WifiOff, Lock } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { USER_CATEGORIES } from '@banao/tool-registry';
import { FeedbackStrip } from '@/components/feedback/FeedbackStrip';
import PhaselineCredit from '@/components/PhaselineCredit';

const POPULAR = [
  { href: '/tool/image-compressor', label: 'Image Compressor' },
  { href: '/tool/pdf-merger', label: 'PDF Merger' },
  { href: '/tool/mortgage-amortization-calculator', label: 'Mortgage Calculator' },
  { href: '/tool/miles-kilometers-converter', label: 'Unit Converter' },
  { href: '/tool/qr-code-generator', label: 'QR Code Generator' },
  { href: '/tool/word-character-counter', label: 'Word Counter' },
  { href: '/discover', label: 'Daily open-source report' }
];

const LEGAL = [
  { href: '/legal/data-guarantee', label: 'Privacy Guarantee' },
  { href: '/legal/privacy', label: 'Privacy Policy' },
  { href: '/legal/terms', label: 'Terms of Service' },
  { href: '/legal/cookies', label: 'Cookie Policy' },
  { href: '/legal/acceptable-use', label: 'Acceptable Use' },
  { href: '/legal/open-source', label: 'Open Source' }
];

export function Footer() {
  return (
    <>
    <FeedbackStrip />
    <footer className="border-t-2 border-pop-ink bg-[#1B1235] text-[#E9E2FF] dark:border-black">
      <div className="container-page pb-12 pt-14 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">

          <div className="col-span-2 max-w-sm space-y-4 lg:col-span-1">
            <BanaoBuzzLogo size="sm" showText={true} isDark={true} />
            <p className="text-[13px] leading-relaxed text-slate-400">
              A private business and utility suite for documents, images, calculations,
              and everyday work. Everything runs in your browser.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[11px] font-medium text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-400" /> Zero uploads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5 text-emerald-400" /> Works offline
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Free account, free forever
              </span>
            </div>
            <p className="flex flex-wrap items-center gap-2 pt-1 text-[13px] text-slate-400">
              Follow us
              <a
                href="https://www.instagram.com/banaobuzz"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
                </svg>
                Instagram
              </a>
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Categories
            </h4>
            <ul className="space-y-2">
              {USER_CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/categories/${cat.id}`} className="text-[13px] text-slate-300 transition-colors hover:text-white">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Popular tools
            </h4>
            <ul className="space-y-2">
              {POPULAR.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[13px] text-slate-300 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Trust & legal
            </h4>
            <ul className="space-y-2">
              {LEGAL.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[13px] text-slate-300 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t-2 border-dashed border-white/15 pt-6 text-[11px] font-semibold text-white/50 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex flex-col gap-2">
            <p>© {new Date().getFullYear()} Banao Buzz. Free for personal and commercial use.</p>
            <p className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
              All systems run locally
            </p>
          </div>
          <PhaselineCredit />
        </div>
      </div>
    </footer>
    </>
  );
}
