'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import { buildReviewMail, FEEDBACK_MAX, readReviewState, shouldAskForReview, TASK_DONE_EVENT, localDay, writeReviewState } from '@/lib/feedback';
import { MailButtons } from './MailButtons';

/** Wait a moment after a task finishes, so the person sees their result first and the pop-up is not in the way. */
const DELAY_MS = 2500;

/**
 * Asks for a star rating after a task is done, at most once a day (and not for a month after a review was sent).
 * It never blocks the page. "Today" is recorded when it appears, so closing it or ignoring it also counts as asked.
 */
export function ReviewPrompt() {
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState('');
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openRef = useRef(false);
  openRef.current = open;

  useEffect(() => {
    const onDone = (e: Event) => {
      if (openRef.current || pending.current) return;
      if (!shouldAskForReview(readReviewState(), new Date())) return;
      const title = String((e as CustomEvent<{ tool?: string }>).detail?.tool ?? '');
      pending.current = setTimeout(() => {
        pending.current = null;
        // Look again: another tab may have asked in the meantime.
        const now = new Date();
        if (!shouldAskForReview(readReviewState(), now)) return;
        writeReviewState({ lastAsked: localDay(now) });
        setTool(title);
        setStars(0);
        setComment('');
        setOpen(true);
      }, DELAY_MS);
    };
    window.addEventListener(TASK_DONE_EVENT, onDone);
    return () => {
      window.removeEventListener(TASK_DONE_EVENT, onDone);
      if (pending.current) clearTimeout(pending.current);
      pending.current = null;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  const mail = buildReviewMail(stars || 5, comment, tool);

  return (
    <div
      role="dialog" aria-modal="false" aria-labelledby="review-title"
      className="modal-in fixed inset-x-3 bottom-20 z-[60] rounded-2xl border-2 border-pop-ink bg-surface p-4 text-text-primary shadow-toon-sm dark:border-black sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[22rem]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="review-title" className="font-display text-base font-extrabold">How was that?</h2>
          <p className="mt-0.5 text-[12.5px] text-text-secondary">Rate Banao Buzz. It takes five seconds.</p>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Not now" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div role="group" aria-label="Your rating" className="mt-3 flex justify-between gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n} type="button" aria-pressed={stars === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} onClick={() => setStars(n)}
            className="flex h-12 flex-1 items-center justify-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Star className={`h-8 w-8 transition-transform ${n <= stars ? 'scale-110 fill-pop-sun text-pop-ink' : 'text-text-muted'}`} strokeWidth={2} aria-hidden="true" />
          </button>
        ))}
      </div>

      {stars > 0 ? (
        <div className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="review-comment" className="block text-[13px] font-bold">Anything to add? (optional)</label>
            <textarea
              id="review-comment" rows={2} value={comment} maxLength={FEEDBACK_MAX} onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
            />
          </div>
          <MailButtons
            message={mail} sendLabel="Send my review"
            onSend={() => { writeReviewState({ reviewedOn: localDay(new Date()) }); setOpen(false); }}
          />
          <p className="text-[11.5px] text-text-muted">This opens your email app with the review written. We store nothing.</p>
        </div>
      ) : (
        <p className="mt-2 text-center text-[12px] text-text-muted">Tap a star</p>
      )}
    </div>
  );
}
