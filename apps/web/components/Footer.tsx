'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Zap, Download, Grid } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#E2E5EB] bg-white text-[#4B5563] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1: Brand & Enterprise Mission */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-[#0F62FE] flex items-center justify-center text-white font-bold text-xs">
                <Grid className="w-3.5 h-3.5" />
              </div>
              <span className="font-extrabold text-[#111827] text-sm tracking-tight">Banao Buzz Suite</span>
            </div>
            <p className="text-[#6B7280] leading-relaxed text-xs">
              Flagship enterprise browser workstation hosting 584 client-side tools running in local device RAM. Certified zero-server data retention.
            </p>
            <div className="flex items-center gap-1.5 text-emerald-700 text-[11px] font-mono font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Air-Gap Verified &bull; Zero Server Storage</span>
            </div>
          </div>

          {/* Col 2: Major App Suites */}
          <div className="space-y-2">
            <h4 className="font-bold text-[#111827] uppercase font-mono text-[11px] tracking-wider mb-2">
              Application Suites
            </h4>
            <div className="space-y-1.5">
              <Link href="/?category=calculators-units" className="block hover:text-[#0F62FE] transition-colors">Financial & Unit Calculators</Link>
              <Link href="/?category=pdf-documents" className="block hover:text-[#0F62FE] transition-colors">PDF & Document Editors</Link>
              <Link href="/?category=image-design" className="block hover:text-[#0F62FE] transition-colors">Image & Graphic Processors</Link>
              <Link href="/?category=developer-security" className="block hover:text-[#0F62FE] transition-colors">Developer & SQL Utilities</Link>
              <Link href="/?category=audio-video" className="block hover:text-[#0F62FE] transition-colors">Media & Waveform Audio</Link>
            </div>
          </div>

          {/* Col 3: Workstation Surfaces */}
          <div className="space-y-2">
            <h4 className="font-bold text-[#111827] uppercase font-mono text-[11px] tracking-wider mb-2">
              Surfaces & Deployment
            </h4>
            <div className="space-y-1.5">
              <Link href="/dashboard" className="block hover:text-[#0F62FE] transition-colors">Desktop Workstation (Zoho/Odoo Style)</Link>
              <Link href="/dashboard" className="block hover:text-[#0F62FE] transition-colors">Mobile Native PWA Shell</Link>
              <Link href="/legal/data-guarantee" className="block hover:text-[#0F62FE] transition-colors">Zero-Server Local Pipeline</Link>
              <Link href="/tool/json-formatter-validator-tree-viewer" className="block hover:text-[#0F62FE] transition-colors">JSON Syntax Validator</Link>
              <Link href="/tool/mortgage-amortization-calculator" className="block hover:text-[#0F62FE] transition-colors">Mortgage Amortization</Link>
            </div>
          </div>

          {/* Col 4: Legal & Governance */}
          <div className="space-y-2">
            <h4 className="font-bold text-[#111827] uppercase font-mono text-[11px] tracking-wider mb-2">
              Legal & Compliance
            </h4>
            <div className="space-y-1.5">
              <Link href="/legal/terms" className="block hover:text-[#0F62FE] transition-colors">Terms of Service</Link>
              <Link href="/legal/privacy" className="block hover:text-[#0F62FE] transition-colors">Zero-Retention Privacy Policy</Link>
              <Link href="/legal/data-guarantee" className="block hover:text-[#0F62FE] transition-colors">Data Retention Guarantee</Link>
              <Link href="/legal/cookies" className="block hover:text-[#0F62FE] transition-colors">Cookie Policy</Link>
              <Link href="/legal/acceptable-use" className="block hover:text-[#0F62FE] transition-colors">Acceptable Use Policy</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-[#F1F3F7] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono text-[#6B7280]">
          <div>
            &copy; {new Date().getFullYear()} Banao Buzz Enterprise Suite &bull; Odoo &bull; Zoho One &bull; WordPress Design North Star.
          </div>
          <div className="flex items-center gap-4">
            <span>Next.js 15 App Router</span>
            <span>&bull;</span>
            <span>Framer Motion 60fps</span>
            <span>&bull;</span>
            <span>PWA Offline</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
