import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  const legalLinks = [
    { href: '/legal/terms', label: 'Terms of Service' },
    { href: '/legal/privacy', label: 'Privacy Policy' },
    { href: '/legal/data-guarantee', label: 'Zero-Retention Guarantee' },
    { href: '/legal/cookies', label: 'Cookie & Storage Disclosure' },
    { href: '/legal/acceptable-use', label: 'Acceptable Use Policy' },
    { href: '/legal/open-source', label: 'Open-Source & Attribution' },
  ];

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans transition-colors">
      <header className="border-b border-border-subtle bg-surface px-6 py-3.5 flex items-center justify-between shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <div className="flex items-center gap-2">
          <BanaoBuzzLogo size="sm" showText={true} />
        </div>
      </header>

      <div className="max-w-6xl mx-auto w-full px-6 py-10 flex-1 flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 shrink-0">
          <div className="sticky top-6 p-4 rounded-xl border border-border-subtle bg-surface shadow-sm space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3 px-2">
              Legal Documents
            </div>
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-2 text-xs font-semibold rounded-lg hover:bg-canvas text-text-secondary hover:text-accent transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </aside>

        <main className="flex-1 max-w-3xl p-8 rounded-xl border border-border-subtle bg-surface shadow-sm prose dark:prose-invert text-text-secondary text-xs leading-relaxed">
          {children}
        </main>
      </div>

      <footer className="border-t border-border-subtle bg-surface px-6 py-6 text-center text-xs text-text-muted">
        Banao Buzz &bull; Private Client-Side Utilities &bull; Zero Server Retention &bull; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
