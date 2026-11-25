'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { reviews } from '@/lib/cloud/reviews';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { ErrorNotice } from '@/components/cloud/ui';
import { isSupabaseConfigured } from '@/lib/supabase';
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
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<CloudError | null>(null);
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
        setSaved(false);
        setSaveError(null);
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

  /** Tapping a star saves the rating at once (one per account; tapping another replaces it). Without the online service it is only used for the email. */
  const choose = async (n: number) => {
    setStars(n);
    setSaveError(null);
    if (!isSupabaseConfigured || !user) return;
    setSaving(true);
    try {
      await reviews.submit(n);
      setSaved(true);
      writeReviewState({ reviewedOn: localDay(new Date()) });
    } catch (err) {
      setSaved(false);
      setSaveError(toCloudError(err));
    } finally {
      setSaving(false);
    }
  };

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
            key={n} type="button" aria-pressed={stars === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} disabled={saving} onClick={() => void choose(n)}
            className="flex h-12 flex-1 items-center justify-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
          >
            <Star className={`h-8 w-8 transition-transform ${n <= stars ? 'scale-110 fill-pop-sun text-pop-ink' : 'text-text-muted'}`} strokeWidth={2} aria-hidden="true" />
          </button>
        ))}
      </div>

      {stars === 0 && <p className="mt-2 text-center text-[12px] text-text-muted">Tap a star</p>}
      {saving && <p role="status" className="mt-2 text-center text-[12.5px] font-bold text-text-secondary">Saving…</p>}
      {saveError && <div className="mt-3"><ErrorNotice error={saveError} /></div>}

      {stars > 0 && !saving && (
        <div className="mt-3 space-y-3">
          {saved && <p role="status" className="text-[13px] font-bold text-emerald-700 dark:text-emerald-400">Thank you! Your {stars}-star rating was saved. You can tap another star to change it.</p>}
          <div className="space-y-1.5">
            <label htmlFor="review-comment" className="block text-[13px] font-bold">{saved ? 'Want to tell us more? (optional)' : 'Anything to add? (optional)'}</label>
            <textarea
              id="review-comment" rows={2} value={comment} maxLength={FEEDBACK_MAX} onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
            />
          </div>
          <MailButtons
            message={mail} sendLabel={saved ? 'Send a comment by email' : 'Send my review'}
            onSend={() => { writeReviewState({ reviewedOn: localDay(new Date()) }); setOpen(false); }}
          />
          <p className="text-[11.5px] text-text-muted">{saved ? 'The comment opens your email app. We keep no text, only the star count.' : 'This opens your email app with the review written. We store nothing.'}</p>
          {saved && <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] w-full rounded-xl border-2 border-pop-ink bg-surface text-[13px] font-extrabold dark:border-black">Close</button>}
        </div>
      )}
    </div>
  );
}
