'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquareHeart } from 'lucide-react';
import { buildFeedbackMail, FEEDBACK_EMAIL, FEEDBACK_KINDS, FEEDBACK_MAX, type FeedbackKind } from '@/lib/feedback';
import { MailButtons } from './MailButtons';

/** Sits just above the footer on every page. Nothing here is stored or sent by us: it opens the person's own email. */
export function FeedbackStrip() {
  const pathname = usePathname();
  const [kind, setKind] = useState<FeedbackKind>('feature');
  const [message, setMessage] = useState('');
  const current = FEEDBACK_KINDS.find((k) => k.id === kind)!;
  const mail = buildFeedbackMail(kind, message, pathname ?? '/');

  return (
    <section aria-labelledby="feedback-title" className="border-t-2 border-pop-ink bg-[#FFF3C4] text-pop-ink dark:border-black">
      <div className="container-page py-8 sm:py-10">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-pop-ink bg-white"><MessageSquareHeart className="h-5 w-5" aria-hidden="true" /></span>
            <div>
              <h2 id="feedback-title" className="font-display text-lg font-extrabold sm:text-xl">Request a feature, leave a review or suggest an improvement</h2>
              <p className="mt-1 text-[13px] leading-relaxed">Pick one, write a line or two, and it opens your email app with the message ready to send to {FEEDBACK_EMAIL}. We keep nothing from this form.</p>
            </div>
          </div>

          <div role="group" aria-label="What is it about?" className="grid gap-2 sm:grid-cols-3">
            {FEEDBACK_KINDS.map((k) => (
              <button
                key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}
                className={`min-h-[44px] rounded-xl border-2 border-pop-ink px-3 text-[13px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${kind === k.id ? 'bg-pop-ink text-white' : 'bg-white hover:bg-[#FFF8DC]'}`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="feedback-message" className="block text-[13px] font-bold">Your message (optional)</label>
            <textarea
              id="feedback-message" rows={3} value={message} maxLength={FEEDBACK_MAX} onChange={(e) => setMessage(e.target.value)} placeholder={current.prompt}
              className="w-full rounded-xl border-2 border-pop-ink bg-white px-3.5 py-2.5 text-sm text-pop-ink outline-none focus:ring-2 focus:ring-accent"
            />
            <p className="text-right text-[11.5px] font-semibold" aria-live="polite">{message.length}/{FEEDBACK_MAX}</p>
          </div>

          <MailButtons message={mail} sendLabel="Open in my email app" />
        </div>
      </div>
    </section>
  );
}
