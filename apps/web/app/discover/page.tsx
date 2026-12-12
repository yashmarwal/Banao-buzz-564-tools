import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DiscoveryReport } from '@/components/discover/DiscoveryReport';

export const metadata: Metadata = {
  title: 'Open-source discoveries — Banao Buzz',
  description: 'Useful open-source projects, checked against GitHub and reported once a day. Free to read.'
};

export default function DiscoverPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <p className="mb-6 rounded-xl border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-text-muted">
          These projects belong to their own makers and are hosted on GitHub. Banao Buzz does not write, own, test or support them, and listing one is not an endorsement. The evaluations are written by an AI model from public GitHub information, so they can be wrong or out of date. Read each project&apos;s licence and check it yourself before you use it. See the <a className="underline" href="/legal/terms#third-party-projects">Terms</a> for who is responsible.
        </p>
        <header className="mb-3 space-y-1.5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-text-muted">Open-Source Intelligence Report</p>
          <h1 className="font-display text-[26px] font-extrabold leading-tight text-text-primary">Useful open-source projects, found for you</h1>
        </header>
        <DiscoveryReport />
      </main>
      <Footer />
    </>
  );
}
