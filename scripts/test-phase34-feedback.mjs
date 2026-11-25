/**
 * Phase 34: feedback by email and the once-a-day review pop-up. The messages must be complete and safely encoded, and
 * the "ask at most once a day" rule must hold across midnight, bad stored data and a changed clock.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const f = jiti(path.resolve(rootDir, 'apps/web/lib/feedback.ts'));

const parse = (href) => {
  const u = new URL(href);
  return { to: decodeURIComponent(u.pathname), subject: u.searchParams.get('subject'), body: u.searchParams.get('body'), protocol: u.protocol };
};

describe('Phase 34 — the feedback message', () => {
  it('goes to connect@phaseline.in and says what kind it is, which page, and the message', () => {
    for (const [kind, label] of [['feature', 'Request a feature'], ['review', 'Leave a review'], ['improvement', 'Suggest an improvement']]) {
      const m = f.buildFeedbackMail(kind, 'Please add dark charts', '/tool/pdf-merger');
      const p = parse(m.href);
      assert.equal(p.protocol, 'mailto:');
      assert.equal(p.to, 'connect@phaseline.in');
      assert.ok(p.subject.startsWith('Banao Buzz: '));
      assert.ok(p.body.includes(`Type: ${label}`));
      assert.ok(p.body.includes('Page I was on: /tool/pdf-merger'));
      assert.ok(p.body.includes('Please add dark charts'));
    }
  });

  it('an empty message still opens a useful email, with a prompt to fill in', () => {
    const p = parse(f.buildFeedbackMail('feature', '   ', '/').href);
    assert.ok(p.body.includes('what you would like to be able to do'));
  });

  it('survives hostile text: ampersands, hash, newlines, emoji and header-injection attempts stay inside the body', () => {
    const nasty = 'a&b=c#d?e\nBcc: evil@example.com\r\nSubject: hacked 😀 %0D%0ABcc: x@y.z';
    const m = f.buildFeedbackMail('improvement', nasty, '/x?y=1&z=2');
    const u = new URL(m.href);
    assert.deepEqual([...u.searchParams.keys()].sort(), ['body', 'subject']); // nothing smuggled in as a header
    assert.equal(u.searchParams.get('body').includes(nasty), true);
    assert.equal(u.searchParams.get('subject'), 'Banao Buzz: Improvement');
    assert.ok(!m.href.includes('\n') && !m.href.includes(' '));
  });

  it('the message is cut at 1000 characters so the link stays within what email apps accept', () => {
    const m = f.buildFeedbackMail('feature', 'x'.repeat(5000), '/');
    assert.ok(m.body.includes('x'.repeat(1000)) && !m.body.includes('x'.repeat(1001)));
    assert.ok(m.href.length < 4000);
  });

  it('an unknown kind falls back to a feature request instead of breaking', () => {
    assert.ok(parse(f.buildFeedbackMail('nonsense', 'hi', '/').href).body.includes('Type: Request a feature'));
  });
});

describe('Phase 34 — the review message', () => {
  it('shows the stars, the tool and the comment', () => {
    const p = parse(f.buildReviewMail(4, 'Very handy', 'Word Counter').href);
    assert.equal(p.to, 'connect@phaseline.in');
    assert.equal(p.subject, 'Banao Buzz review: 4 out of 5 stars');
    assert.ok(p.body.includes('Rating: ★★★★☆ (4 out of 5)'));
    assert.ok(p.body.includes('Tool I just used: Word Counter'));
    assert.ok(p.body.includes('Very handy'));
  });
  it('keeps the rating between 1 and 5 whatever it is given', () => {
    assert.ok(parse(f.buildReviewMail(0, '', 'x').href).subject.includes('1 out of 5'));
    assert.ok(parse(f.buildReviewMail(99, '', 'x').href).subject.includes('5 out of 5'));
    assert.ok(parse(f.buildReviewMail(3.6, '', 'x').href).subject.includes('4 out of 5'));
  });
  it('no comment and no tool are said plainly', () => {
    const p = parse(f.buildReviewMail(5, '', '').href);
    assert.ok(p.body.includes('(no comment)') && p.body.includes('(not given)'));
  });
});

describe('Phase 34 — asking at most once a day', () => {
  const at = (y, mo, d, h = 12, mi = 0) => new Date(y, mo - 1, d, h, mi);

  it('a first-time visitor may be asked', () => assert.equal(f.shouldAskForReview({}, at(2026, 11, 26)), true));

  it('not again later the same day, even a minute before midnight', () => {
    const s = { lastAsked: '2026-11-26' };
    assert.equal(f.shouldAskForReview(s, at(2026, 11, 26, 0, 1)), false);
    assert.equal(f.shouldAskForReview(s, at(2026, 11, 26, 23, 59)), false);
  });

  it('may be asked again on the next calendar day, including across a month and a year', () => {
    assert.equal(f.shouldAskForReview({ lastAsked: '2026-11-26' }, at(2026, 11, 27, 0, 1)), true);
    assert.equal(f.shouldAskForReview({ lastAsked: '2026-11-30' }, at(2026, 12, 1)), true);
    assert.equal(f.shouldAskForReview({ lastAsked: '2026-12-31' }, at(2027, 1, 1)), true);
  });

  it('after a review was sent, leaves the person alone for 30 days, then asks again', () => {
    const s = { lastAsked: '2026-11-26', reviewedOn: '2026-11-26' };
    assert.equal(f.shouldAskForReview(s, at(2026, 11, 27)), false);
    assert.equal(f.shouldAskForReview(s, at(2026, 12, 25)), false); // day 29
    assert.equal(f.shouldAskForReview(s, at(2026, 12, 26)), true); // day 30
  });

  it('bad stored dates are ignored instead of blocking or crashing', () => {
    for (const lastAsked of ['', 'yesterday', '2026-13-45x', '26/11/2026']) assert.equal(f.shouldAskForReview({ lastAsked }, at(2026, 11, 26)), true);
    assert.equal(f.shouldAskForReview({ reviewedOn: 'soon' }, at(2026, 11, 26)), true);
  });

  it('a stored date in the future (the clock was changed) does not block asking forever', () => {
    assert.equal(f.shouldAskForReview({ lastAsked: '2030-01-01' }, at(2026, 11, 26)), true);
    assert.equal(f.shouldAskForReview({ reviewedOn: '2030-01-01' }, at(2026, 11, 26)), true);
  });

  it('today is the local calendar date, with zero padding', () => {
    assert.equal(f.localDay(at(2026, 1, 5, 0, 5)), '2026-01-05');
    assert.equal(f.localDay(at(2026, 12, 31, 23, 59)), '2026-12-31');
  });
});

describe('Phase 34 — the saved state', () => {
  it('reads and writes safely when storage works, and when it is missing or holds rubbish', () => {
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    assert.deepEqual(f.readReviewState(), {});
    f.writeReviewState({ lastAsked: '2026-11-26' });
    f.writeReviewState({ reviewedOn: '2026-11-26' }); // adding one field keeps the other
    assert.deepEqual(f.readReviewState(), { lastAsked: '2026-11-26', reviewedOn: '2026-11-26' });
    store.set(f.REVIEW_KEY, '{not json');
    assert.deepEqual(f.readReviewState(), {});
    store.set(f.REVIEW_KEY, JSON.stringify({ lastAsked: 5, reviewedOn: { x: 1 } }));
    assert.deepEqual(f.readReviewState(), {});
    globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    assert.deepEqual(f.readReviewState(), {});
    assert.doesNotThrow(() => f.writeReviewState({ lastAsked: '2026-11-26' }));
    delete globalThis.localStorage;
  });
});
