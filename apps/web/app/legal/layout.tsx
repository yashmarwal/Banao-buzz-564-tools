import React from 'react';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  const legalLinks = [
    { href: '/legal/terms', label: 'Terms of Service' },
    { href: '/legal/privacy', label: 'Privacy Policy' },
    { href: '/legal/data-guarantee', label: 'Zero-Retention Guarantee' },
    { href: '/legal/cookies', label: 'Cookie Policy' },
    { href: '/legal/acceptable-use', label: 'Acceptable Use' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col font-sans">
      <header className="border-b border-[#E2E5EB] bg-white px-6 py-3.5 flex items-center justify-between shadow-enterprise">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B5563] hover:text-[#111827] transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Workstation</span>
        </Link>
        <div className="flex items-center gap-2">
          <BanaoBuzzLogo size="sm" showText={true} />
        </div>
      </header>

      <div className="max-w-6xl mx-auto w-full px-6 py-10 flex-1 flex flex-col md:flex-row gap-10">
        <aside className="w-full md:w-64 shrink-0">
          <div className="sticky top-6 p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-[#6B7280] mb-3 px-2">
              Legal Documents
            </div>
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-2 text-xs font-semibold rounded-md hover:bg-[#F8F9FA] text-[#4B5563] hover:text-[#0F62FE] transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </aside>

        <main className="flex-1 max-w-3xl p-8 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise prose text-[#4B5563] text-xs leading-relaxed">
          {children}
        </main>
      </div>

      <footer className="border-t border-[#E2E5EB] bg-white px-6 py-6 text-center text-xs text-[#6B7280] font-mono shadow-enterprise">
        Banao Buzz Suite &bull; Ephemeral Client-Side Utilities &bull; Zero Server Retention &bull; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
