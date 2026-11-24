import React from 'react';
import Link from 'next/link';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const LEGAL_LINKS = [
  { href: '/legal/terms', label: 'Terms of Service' },
  { href: '/legal/privacy', label: 'Privacy Policy' },
  { href: '/legal/data-guarantee', label: 'Zero-Retention Guarantee' },
  { href: '/legal/cookies', label: 'Cookie & Storage Disclosure' },
  { href: '/legal/acceptable-use', label: 'Acceptable Use Policy' },
  { href: '/legal/open-source', label: 'Open-Source & Attribution' }
];

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-text-primary">
      <Navbar />

      <div className="container-page flex-1 py-8 lg:py-12">
        <nav className="mb-6 flex items-center gap-1.5 text-[12px] text-text-muted" aria-label="Breadcrumb">
          <Link href="/" className="font-medium transition-colors hover:text-text-primary">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-medium text-text-primary">Legal</span>
        </nav>

        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <aside className="w-full shrink-0 lg:w-64">
            <div className="lg:sticky lg:top-24">
              <p className="eyebrow mb-3 px-1">Legal documents</p>
              <nav className="space-y-0.5" aria-label="Legal documents">
                {LEGAL_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="block rounded-lg px-3 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-5 hidden rounded-xl border border-border-subtle bg-surface p-4 lg:block">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <p className="mt-3 text-[12px] font-semibold text-text-primary">Zero-retention policy</p>
                <p className="mt-1 text-[12px] leading-relaxed text-text-secondary">
                  Files and inputs are processed in your browser and never stored on a server.
                </p>
              </div>
            </div>
          </aside>

          <main className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface px-5 py-6 sm:px-8 sm:py-8">
            <div className="max-w-3xl text-[13px] leading-relaxed text-text-secondary [&_h1]:mb-3 [&_h1]:text-[26px] [&_h1]:font-semibold [&_h1]:tracking-[-0.03em] [&_h1]:text-text-primary sm:[&_h1]:text-[30px] [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h2]:text-text-primary [&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:text-[13px] [&_h3]:font-semibold [&_h3]:text-text-primary [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:font-medium [&_a]:text-accent [&_a]:hover:underline">
              {children}
            </div>
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}
