/**
 * Feedback by email. Nothing is sent to or kept by us: a link opens the person's own email app with the message
 * already written, and they press Send. The review pop-up asks at most once a day, and the only thing remembered is
 * the date, in this browser.
 */
export const FEEDBACK_EMAIL = 'connect@phaseline.in';
export const FEEDBACK_MAX = 1000;
/** After someone has sent a review we leave them alone for this long. */
export const REVIEWED_QUIET_DAYS = 30;

export type FeedbackKind = 'feature' | 'review' | 'improvement';
export const FEEDBACK_KINDS: { id: FeedbackKind; label: string; subject: string; prompt: string }[] = [
  { id: 'feature', label: 'Request a feature', subject: 'Feature request', prompt: 'Tell us what you would like to be able to do, and why it would help you.' },
  { id: 'review', label: 'Leave a review', subject: 'Review', prompt: 'Tell us what you like, and what could be better.' },
  { id: 'improvement', label: 'Suggest an improvement', subject: 'Improvement', prompt: 'Tell us what is hard, slow or confusing, and what would make it better.' }
];

export interface Mail { subject: string; body: string; href: string }

const mail = (subject: string, lines: string[]): Mail => {
  const body = lines.join('\r\n');
  return { subject, body, href: `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
};

/** The message for the "request a feature, review or improvement" form. `page` is the address path the person was on. */
export function buildFeedbackMail(kind: FeedbackKind, message: string, page: string): Mail {
  const k = FEEDBACK_KINDS.find((x) => x.id === kind) ?? FEEDBACK_KINDS[0];
  const text = message.trim().slice(0, FEEDBACK_MAX);
  return mail(`Banao Buzz: ${k.subject}`, [`Type: ${k.label}`, `Page I was on: ${page || '/'}`, '', 'My message:', text || `(${k.prompt})`]);
}

/** The message for the star-rating pop-up. */
export function buildReviewMail(stars: number, comment: string, tool: string): Mail {
  const n = Math.min(5, Math.max(1, Math.round(stars)));
  const text = comment.trim().slice(0, FEEDBACK_MAX);
  return mail(`Banao Buzz review: ${n} out of 5 stars`, [
    `Rating: ${'★'.repeat(n)}${'☆'.repeat(5 - n)} (${n} out of 5)`,
    tool ? `Tool I just used: ${tool}` : 'Tool I just used: (not given)',
    '',
    'What I think:',
    text || '(no comment)'
  ]);
}

// ----------------------------------------------------------------------------------------------- once a day
export interface ReviewState { lastAsked?: string; reviewedOn?: string }
export const REVIEW_KEY = 'banao_review_v1';
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date where the person is (not UTC), as 2026-11-26. */
export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** May we show the review pop-up now? Never twice in one day, and not for a while after a review was sent. */
export function shouldAskForReview(state: ReviewState, now: Date): boolean {
  const today = localDay(now);
  if (state.lastAsked && DAY.test(state.lastAsked) && state.lastAsked === today) return false;
  if (state.reviewedOn && DAY.test(state.reviewedOn)) {
    const since = daysBetween(state.reviewedOn, today);
    if (since >= 0 && since < REVIEWED_QUIET_DAYS) return false;
  }
  return true;
}

export function readReviewState(): ReviewState {
  try {
    const raw = JSON.parse(localStorage.getItem(REVIEW_KEY) || '{}');
    if (!raw || typeof raw !== 'object') return {};
    const state: ReviewState = {};
    if (typeof raw.lastAsked === 'string' && DAY.test(raw.lastAsked)) state.lastAsked = raw.lastAsked;
    if (typeof raw.reviewedOn === 'string' && DAY.test(raw.reviewedOn)) state.reviewedOn = raw.reviewedOn;
    return state;
  } catch {
    return {};
  }
}

export function writeReviewState(patch: ReviewState): void {
  try { localStorage.setItem(REVIEW_KEY, JSON.stringify({ ...readReviewState(), ...patch })); } catch { /* storage blocked: we may ask again, nothing breaks */ }
}

// ---------------------------------------------------------------------------------------------- the signal
export const TASK_DONE_EVENT = 'banao:task-done';

/** A tool finished successfully. The review pop-up listens for this and decides whether it is time to ask. */
export function announceTaskDone(toolTitle: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TASK_DONE_EVENT, { detail: { tool: toolTitle } }));
}
