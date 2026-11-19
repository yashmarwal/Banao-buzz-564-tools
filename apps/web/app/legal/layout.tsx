import React from 'react';
import Link from 'next/link';
import { Shield, ArrowLeft } from 'lucide-react';

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  const legalLinks = [
    { href: '/legal/terms', label: 'Terms of Service' },
    { href: '/legal/privacy', label: 'Privacy Policy' },
    { href: '/legal/data-guarantee', label: 'Zero-Retention Guarantee' },
    { href: '/legal/cookies', label: 'Cookie Policy' },
    { href: '/legal/acceptable-use', label: 'Acceptable Use' },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans">
      <header className="border-b border-zinc-800 bg-[#0c0c0e] px-6 py-4 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Workbench</span>
        </Link>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
          <Shield className="w-4 h-4 text-[#ff4400]" />
          <span>Legal & Compliance Suite</span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full px-6 py-12 flex-1 flex flex-col md:flex-row gap-12">
        <aside className="w-full md:w-64 shrink-0">
          <div className="sticky top-8 space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-3 px-3">
              Documents
            </div>
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-2 text-sm rounded border border-transparent hover:border-zinc-800 hover:bg-zinc-900/60 text-zinc-300 hover:text-white transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </aside>

        <main className="flex-1 max-w-3xl prose prose-invert prose-zinc text-zinc-300 text-sm leading-relaxed">
          {children}
        </main>
      </div>

      <footer className="border-t border-zinc-900 bg-[#09090b] px-6 py-6 text-center text-xs text-zinc-600 font-mono">
        Banao Buzz 564 &bull; Ephemeral Client-Side Utilities &bull; Zero Server Retention &bull; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
