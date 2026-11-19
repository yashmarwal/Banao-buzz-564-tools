import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Zap, Download } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-[#0c0c0e] text-zinc-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1: Brand & Promise */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-[#ff4400] flex items-center justify-center text-white font-bold text-xs">
                564
              </div>
              <span className="font-bold text-white text-sm">Banao Buzz</span>
            </div>
            <p className="text-zinc-400 leading-relaxed text-xs">
              A free, open utility suite offering 580+ client-side tools running in your browser memory. Private, offline-ready, with zero data retention.
            </p>
            <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-mono">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verifiable Zero-Server Storage</span>
            </div>
          </div>

          {/* Col 2: Popular Categories */}
          <div className="space-y-2">
            <h4 className="font-semibold text-white uppercase font-mono text-[11px] tracking-wider mb-2">
              Tool Categories
            </h4>
            <div className="space-y-1.5">
              <Link href="/?category=calculators-units" className="block hover:text-white transition-colors">Calculators & Units</Link>
              <Link href="/?category=pdf-documents" className="block hover:text-white transition-colors">PDF & Documents</Link>
              <Link href="/?category=image-design" className="block hover:text-white transition-colors">Image & Design</Link>
              <Link href="/?category=developer-security" className="block hover:text-white transition-colors">Developer & Security</Link>
              <Link href="/?category=audio-video" className="block hover:text-white transition-colors">Audio & Video</Link>
            </div>
          </div>

          {/* Col 3: Product & PWA */}
          <div className="space-y-2">
            <h4 className="font-semibold text-white uppercase font-mono text-[11px] tracking-wider mb-2">
              Platform
            </h4>
            <div className="space-y-1.5">
              <Link href="/dashboard" className="block hover:text-white transition-colors">SaaS Dashboard</Link>
              <Link href="/legal/data-guarantee" className="block hover:text-white transition-colors">Zero-Retention Guarantee</Link>
              <Link href="/tool/json-formatter-validator-tree-viewer" className="block hover:text-white transition-colors">JSON Formatter & Validator</Link>
              <Link href="/tool/mortgage-amortization-calculator" className="block hover:text-white transition-colors">Mortgage Calculator</Link>
              <Link href="/tool/strong-password-generator" className="block hover:text-white transition-colors">Strong Password Generator</Link>
            </div>
          </div>

          {/* Col 4: Legal Suite */}
          <div className="space-y-2">
            <h4 className="font-semibold text-white uppercase font-mono text-[11px] tracking-wider mb-2">
              Legal & Compliance
            </h4>
            <div className="space-y-1.5">
              <Link href="/legal/terms" className="block hover:text-white transition-colors">Terms of Service</Link>
              <Link href="/legal/privacy" className="block hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/legal/data-guarantee" className="block hover:text-white transition-colors">Data Retention Guarantee</Link>
              <Link href="/legal/cookies" className="block hover:text-white transition-colors">Cookie Policy</Link>
              <Link href="/legal/acceptable-use" className="block hover:text-white transition-colors">Acceptable Use Policy</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono text-zinc-500">
          <div>
            &copy; {new Date().getFullYear()} Banao Buzz 564 &bull; Built with Anti-Slop Swiss Craftsmanship.
          </div>
          <div className="flex items-center gap-4">
            <span>Next.js 15 App Router</span>
            <span>&bull;</span>
            <span>Supabase Auth</span>
            <span>&bull;</span>
            <span>Installable PWA</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
