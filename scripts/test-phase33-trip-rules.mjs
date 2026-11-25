/**
 * Phase 33: the trip planner's pure rules. The screen checks what a person typed before sending it (and must agree
 * with the database), and the expense split is plain arithmetic that has to be exact: whole numbers, nobody ever
 * loses or gains a unit, and the settle-up list really does bring everyone to zero.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createDb } from './lib/pg-harness.mjs';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const rules = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/trip-rules.ts'));
const { splitExpenses, checkTripDraft, checkItemDraft, checkExpenseDraft, formatMoney, dayDate } = rules;

const members = (n) => Array.from({ length: n }, (_, i) => ({ member: i, name: `P${i}` }));
const exp = (id, amount, paid_by, participants) => ({ id, title: `e${id}`, amount, paid_by, participants });
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

describe('Phase 33 — splitting expenses', () => {
  it('nothing to split gives everyone zero and no payments', () => {
    const r = splitExpenses(members(3), []);
    assert.deepEqual(r.balances.map((b) => b.balance), [0, 0, 0]);
    assert.deepEqual(r.payments, []);
  });

  it('an even split: one person paid 300 for three, so the others owe 100 each', () => {
    const r = splitExpenses(members(3), [exp(1, 300, 0, [0, 1, 2])]);
    assert.deepEqual(r.balances.map((b) => b.balance), [200, -100, -100]);
    assert.deepEqual(r.payments.map((p) => [p.from, p.to, p.amount]).sort(), [[1, 0, 100], [2, 0, 100]]);
  });

  it('an uneven split never loses a unit: 100 among three is 34 + 33 + 33 in some order', () => {
    const r = splitExpenses(members(3), [exp(1, 100, 0, [0, 1, 2])]);
    assert.equal(sum(r.balances.map((b) => b.balance)), 0);
    const owed = r.balances.map((b) => (b.member === 0 ? 100 : 0) - b.balance).sort((a, b) => a - b);
    assert.deepEqual(owed, [33, 33, 34]);
  });

  it('the extra units are shared out between expenses, not always given to the same person', () => {
    const list = [1, 2, 3].map((id) => exp(id, 100, 0, [0, 1, 2]));
    const r = splitExpenses(members(3), list);
    const owed = r.balances.map((b) => (b.member === 0 ? 300 : 0) - b.balance);
    assert.deepEqual(owed.sort((a, b) => a - b), [100, 100, 100]);
  });

  it('paying for something you did not share in is counted: the payer is owed it all', () => {
    const r = splitExpenses(members(3), [exp(1, 90, 0, [1, 2])]);
    assert.deepEqual(r.balances.map((b) => b.balance), [90, -45, -45]);
  });

  it('opposite expenses cancel out', () => {
    const r = splitExpenses(members(2), [exp(1, 50, 0, [0, 1]), exp(2, 50, 1, [0, 1])]);
    assert.deepEqual(r.payments, []);
  });

  it('a person with no expenses at all is not in the way', () => {
    const r = splitExpenses(members(4), [exp(1, 100, 0, [0, 1])]);
    assert.equal(r.balances.find((b) => b.member === 3).balance, 0);
    assert.deepEqual(r.payments.map((p) => [p.from, p.to, p.amount]), [[1, 0, 50]]);
  });

  it('people who left the trip are ignored if an old expense mentions them', () => {
    const r = splitExpenses(members(2), [exp(1, 100, 0, [0, 1, 7])]);
    assert.equal(sum(r.balances.map((b) => b.balance)), 0);
    assert.ok(r.payments.every((p) => p.from !== 7 && p.to !== 7));
  });

  it('property: 3,000 random trips always end at exactly zero, with whole numbers and at most (people - 1) payments', () => {
    let seed = 12345;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
    for (let trial = 0; trial < 3000; trial++) {
      const n = 2 + rnd(9);
      const ms = members(n);
      const list = [];
      const count = rnd(31);
      for (let i = 0; i < count; i++) {
        const k = 1 + rnd(n);
        const parts = [...new Set(Array.from({ length: k }, () => rnd(n)))];
        list.push(exp(i + 1, 1 + rnd(5000000), rnd(n), parts));
      }
      const r = splitExpenses(ms, list);
      assert.equal(sum(r.balances.map((b) => b.balance)), 0, `trial ${trial} balances`);
      assert.ok(r.balances.every((b) => Number.isInteger(b.balance)));
      assert.ok(r.payments.length <= Math.max(0, n - 1), `trial ${trial} payments ${r.payments.length}`);
      const after = new Map(r.balances.map((b) => [b.member, b.balance]));
      for (const p of r.payments) {
        assert.ok(Number.isInteger(p.amount) && p.amount > 0);
        assert.notEqual(p.from, p.to);
        after.set(p.from, after.get(p.from) + p.amount);
        after.set(p.to, after.get(p.to) - p.amount);
      }
      for (const v of after.values()) assert.equal(v, 0, `trial ${trial} not settled`);
    }
  });

  it('the largest amount the database allows does not overflow', () => {
    const r = splitExpenses(members(10), [exp(1, 9999999999, 3, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])]);
    assert.equal(sum(r.balances.map((b) => b.balance)), 0);
  });
});

describe('Phase 33 — what a person typed, before it is sent', () => {
  it('a good trip passes, and the title and name are trimmed', () => {
    const r = checkTripDraft({ title: '  Goa  ', destination: '', start: '', days: 3, currency: '₹', name: ' Asha ' });
    assert.equal(r.ok, true);
    assert.equal(r.value.title, 'Goa');
    assert.equal(r.value.name, 'Asha');
  });
  it('rejects an empty title, a bad day count, a bad date, an empty name and over-long text', () => {
    const bad = (o, field) => { const r = checkTripDraft({ title: 'T', destination: '', start: '', days: 2, currency: '', name: 'A', ...o }); assert.equal(r.ok, false); assert.equal(r.field, field); };
    bad({ title: '   ' }, 'title');
    bad({ title: 'x'.repeat(81) }, 'title');
    bad({ days: 0 }, 'days');
    bad({ days: 11 }, 'days');
    bad({ days: 2.5 }, 'days');
    bad({ start: '2026-02-30' }, 'date');
    bad({ start: 'tomorrow' }, 'date');
    bad({ name: '' }, 'name');
    bad({ name: 'n'.repeat(31) }, 'name');
    bad({ destination: 'd'.repeat(61) }, 'destination');
    bad({ currency: 'c'.repeat(9) }, 'currency');
  });
  it('a plan needs a day inside the trip, a real time, and something to do', () => {
    const ok = checkItemDraft({ day: 2, time: '09:30', what: 'Beach', place: '', note: '' }, 3);
    assert.equal(ok.ok, true);
    const bad = (o, field) => { const r = checkItemDraft({ day: 1, time: '', what: 'x', place: '', note: '', ...o }, 3); assert.equal(r.ok, false); assert.equal(r.field, field); };
    bad({ day: 4 }, 'day');
    bad({ day: 0 }, 'day');
    bad({ time: '9:30' }, 'time');
    bad({ time: '24:00' }, 'time');
    bad({ time: '12:60' }, 'time');
    bad({ what: ' ' }, 'what');
    bad({ what: 'w'.repeat(81) }, 'what');
    bad({ place: 'p'.repeat(81) }, 'place');
    bad({ note: 'n'.repeat(201) }, 'note');
  });
  it('an expense needs a whole positive amount, within the limit', () => {
    assert.equal(checkExpenseDraft({ title: 'Dinner', amount: '1200', paidBy: 0 }).ok, true);
    const bad = (o, field) => { const r = checkExpenseDraft({ title: 'Dinner', amount: '10', paidBy: 0, ...o }); assert.equal(r.ok, false); assert.equal(r.field, field); };
    bad({ title: '' }, 'title');
    bad({ amount: '' }, 'amount');
    bad({ amount: '0' }, 'amount');
    bad({ amount: '-5' }, 'amount');
    bad({ amount: '12.5' }, 'amount');
    bad({ amount: '1e3' }, 'amount');
    bad({ amount: '10000000000' }, 'amount');
    bad({ paidBy: null }, 'paid_by');
    assert.equal(checkExpenseDraft({ title: 'x', amount: ' 250 ', paidBy: 1 }).value.amount, 250);
  });
  it('money is written with grouping and the trip currency', () => {
    assert.equal(formatMoney(1234567, '₹'), '₹12,34,567'.replace('12,34,567', (1234567).toLocaleString('en-IN')));
    assert.equal(formatMoney(5, ''), '5');
    assert.equal(formatMoney(-5, 'USD'), '-USD 5');
  });
  it('a trip with a start date gives each day its own date, and none without', () => {
    assert.equal(dayDate('2027-03-30', 1), '2027-03-30');
    assert.equal(dayDate('2027-03-30', 3), '2027-04-01');
    assert.equal(dayDate('2027-12-31', 2), '2028-01-01');
    assert.equal(dayDate(null, 2), null);
  });
});

describe('Phase 33 — the screen checks agree with the database', () => {
  let h, user;
  before(async () => { h = await createDb(); user = await h.user('screen'); });
  after(async () => { await h.close(); });

  it('every trip draft the screen accepts, the database accepts; every one it refuses, the database refuses', async () => {
    const cases = [
      { title: 'Goa', destination: 'Goa', start: '2027-01-05', days: 3, currency: '₹', name: 'Asha' },
      { title: '', destination: '', start: '', days: 3, currency: '', name: 'Asha' },
      { title: 'x'.repeat(81), destination: '', start: '', days: 3, currency: '', name: 'Asha' },
      { title: 'T', destination: '', start: '2026-02-30', days: 3, currency: '', name: 'Asha' },
      { title: 'T', destination: '', start: '', days: 11, currency: '', name: 'Asha' },
      { title: 'T', destination: '', start: '', days: 1, currency: '', name: '' },
      { title: 'T', destination: 'd'.repeat(61), start: '', days: 1, currency: '', name: 'A' },
      { title: 'T', destination: '', start: '', days: 10, currency: '12345678', name: 'n'.repeat(30) }
    ];
    for (const c of cases) {
      const local = checkTripDraft(c);
      let dbOk = true;
      try {
        await h.rpc(user, 'create_trip', { p_title: c.title, p_destination: c.destination, p_start: c.start, p_days: c.days, p_currency: c.currency, p_name: c.name });
        await h.sql('delete from cloud_trips where owner = $1', [user]);
      } catch { dbOk = false; await h.sql('delete from cloud_trips where owner = $1', [user]); }
      assert.equal(local.ok, dbOk, JSON.stringify(c));
    }
  });
});
