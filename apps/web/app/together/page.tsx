import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CalendarPlus, IndianRupee, Users } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GroupRoom } from '@/components/studio/GroupRoom';

export const metadata: Metadata = {
  title: 'Plan together — one link, one fair decision',
  description:
    'Start a group plan, share one link, and let everyone add a budget and a vote. Buzz scores the options fairly, locks the plan, splits the bill with UPI links and exports a calendar invite.'
};

export default function TogetherPage() {
  return (
    <>
      <Navbar />
      <main className="container-page py-8 lg:py-12">
        <div className="mb-6">
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-text-muted hover:text-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Buzz Studio
          </Link>
          <p className="eyebrow mt-3 text-accent">Together</p>
          <h1 className="mt-1 max-w-2xl font-display text-[32px] font-extrabold leading-[1.03] tracking-tight text-text-primary sm:text-[42px]">
            Group plans that actually settle.
          </h1>
          <p className="mt-3 max-w-2xl text-[13.5px] font-semibold leading-relaxed text-text-secondary sm:text-[14.5px]">
            Everyone adds a budget and a vote to one link. Buzz picks the option where the fewest people get stretched,
            then splits the bill, writes the UPI links and exports the calendar invite. No app, no account.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-sun px-2.5 py-1 text-[11px] font-extrabold text-pop-ink">
              <Users className="h-3 w-3" /> One shared link
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-mint px-2.5 py-1 text-[11px] font-extrabold text-pop-ink">
              <IndianRupee className="h-3 w-3" /> UPI split
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-sky px-2.5 py-1 text-[11px] font-extrabold text-pop-ink">
              <CalendarPlus className="h-3 w-3" /> Calendar invite
            </span>
          </div>
        </div>

        <GroupRoom />
      </main>
      <Footer />
    </>
  );
}
