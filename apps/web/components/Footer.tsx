'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Heart } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { USER_CATEGORIES } from '@banao/tool-registry';

export function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-surface text-text-secondary text-xs transition-colors duration-150">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1: Brand & Mission */}
          <div className="space-y-3">
            <Link href="/" className="inline-block" aria-label="Banao Buzz Home">
              <BanaoBuzzLogo size="sm" showText={true} />
            </Link>
            <p className="text-text-muted leading-relaxed text-xs">
              Fast, free, and private online tools that run directly in your browser. No signups, no watermarks, and no file uploads to external servers.
            </p>
            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Runs on your device &bull; Private</span>
            </div>
          </div>

          {/* Col 2: The 6 User-Facing Categories */}
          <div className="space-y-2">
            <h4 className="font-bold text-text-primary uppercase text-[11px] tracking-wider mb-2">
              Tool Categories
            </h4>
            <div className="space-y-1.5">
              {USER_CATEGORIES.map(cat => (
                <Link 
                  key={cat.id} 
                  href={`/?category=${cat.id}`} 
                  className="block hover:text-accent transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Col 3: Popular Free Tools */}
          <div className="space-y-2">
            <h4 className="font-bold text-text-primary uppercase text-[11px] tracking-wider mb-2">
              Popular Tools
            </h4>
            <div className="space-y-1.5">
              <Link href="/tool/image-compressor" className="block hover:text-accent transition-colors">Image Compressor</Link>
              <Link href="/tool/pdf-merger" className="block hover:text-accent transition-colors">PDF Merger</Link>
              <Link href="/tool/mortgage-amortization-calculator" className="block hover:text-accent transition-colors">Mortgage & Loan Calculator</Link>
              <Link href="/tool/miles-kilometers-converter" className="block hover:text-accent transition-colors">Miles to Kilometers</Link>
              <Link href="/tool/qr-code-generator" className="block hover:text-accent transition-colors">QR Code Generator</Link>
              <Link href="/tool/bmi-calculator" className="block hover:text-accent transition-colors">BMI & Weight Calculator</Link>
            </div>
          </div>

          {/* Col 4: Legal & Privacy */}
          <div className="space-y-2">
            <h4 className="font-bold text-text-primary uppercase text-[11px] tracking-wider mb-2">
              Privacy & Legal
            </h4>
            <div className="space-y-1.5">
              <Link href="/legal/data-guarantee" className="block hover:text-accent transition-colors">Privacy & Offline Guarantee</Link>
              <Link href="/legal/privacy" className="block hover:text-accent transition-colors">Privacy Policy</Link>
              <Link href="/legal/terms" className="block hover:text-accent transition-colors">Terms of Service</Link>
              <Link href="/legal/cookies" className="block hover:text-accent transition-colors">Cookie Policy</Link>
              <Link href="/legal/acceptable-use" className="block hover:text-accent transition-colors">Acceptable Use Policy</Link>
              <Link href="/legal/open-source" className="block hover:text-accent transition-colors">Open Source</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-border-subtle pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
          <div>
            &copy; {new Date().getFullYear()} Banao Buzz. Free and private in-browser utilities.
          </div>
          <div className="flex items-center gap-2">
            <span>Made for normal users</span>
            <span>&bull;</span>
            <span>100% Free</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
