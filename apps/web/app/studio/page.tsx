import type { Metadata } from 'next';
import Link from 'next/link';
import { Layers, ShieldCheck, Users, Zap } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { PlaybookStudio } from '@/components/studio/PlaybookStudio';

export const metadata: Metadata = {
  title: 'Buzz Studio — chain tools into one finished pack',
  description:
    'One brief runs several certified Banao Buzz engines in order: quote to GST invoice to receipt, margin to break-even, bill split to settlements. Runs in your browser.'
};

export default function StudioPage() {
  return (
    <>
      <Navbar />
      <main className="container-page py-8 lg:py-12">
        <header className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow text-accent">Buzz Studio</p>
            <h1 className="mt-1 font-display text-[34px] font-extrabold leading-[1.02] tracking-tight text-text-primary sm:text-[44px]">
              One brief.
              <span className="text-accent"> The whole toolbox.</span>
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] font-semibold leading-relaxed text-text-secondary sm:text-[14.5px]">
              Individually these tools are useful. Chained, they finish the job: a client quote becomes a tax invoice
              becomes a paid receipt, with the totals reconciled between steps. Same certified engines, one run.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-mint px-2.5 py-1 text-[11px] font-extrabold text-pop-ink">
              <Zap className="h-3 w-3" /> Real engines
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-sky px-2.5 py-1 text-[11px] font-extrabold text-pop-ink">
              <ShieldCheck className="h-3 w-3" /> On device
            </span>
            <Link
              href="/together"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-lilac px-2.5 py-1 text-[11px] font-extrabold text-pop-ink"
            >
              <Users className="h-3 w-3" /> Group room
            </Link>
          </div>
        </header>

        <PlaybookStudio />

        <section className="mt-10 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: 'Shared inputs',
              body: 'Type the brief once. Every step that understands a field — amount, client, items, tax — reads it.'
            },
            {
              title: 'Visible failures',
              body: 'If a step cannot validate your numbers it reports the error in place. No invented figures, no filler.'
            },
            {
              title: 'One deliverable',
              body: 'Download the pack as Markdown alongside the real PDFs each step produced.'
            }
          ].map(item => (
            <div key={item.title} className="rounded-2xl border-2 border-pop-ink bg-surface p-3.5 shadow-toon-sm">
              <p className="flex items-center gap-1.5 font-display text-[13.5px] font-extrabold text-text-primary">
                <Layers className="h-3.5 w-3.5 text-accent" /> {item.title}
              </p>
              <p className="mt-1 text-[12px] font-semibold leading-snug text-text-muted">{item.body}</p>
            </div>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}
