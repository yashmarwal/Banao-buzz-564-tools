import { CLOUD_LIMITS as L } from './limits';
import { CloudError, describeCloudError } from './errors';

/** The biggest single expense, in whole units. The database has the same number inside add_expense. */
export const MAX_TRIP_AMOUNT = 9_999_999_999;

export interface TripMember { member: number; name: string }
export interface TripExpense { id: number; title: string; amount: number; paid_by: number; participants: number[] }
export interface Balance { member: number; name: string; paid: number; owed: number; balance: number }
export interface Payment { from: number; to: number; amount: number }

/**
 * Who owes whom. Every expense is shared equally between the people who were on the trip when it was added; the odd
 * units left over (100 shared by three) are handed out in turn, so over several expenses nobody is always the one who
 * pays extra. Amounts are whole numbers, so the balances always add up to exactly zero. `payments` is a short list of
 * transfers (never more than people - 1) that brings everyone to zero.
 */
export function splitExpenses(members: TripMember[], expenses: TripExpense[]): { balances: Balance[]; payments: Payment[] } {
  const known = new Set(members.map((m) => m.member));
  const paid = new Map<number, number>();
  const owed = new Map<number, number>();
  for (const m of members) { paid.set(m.member, 0); owed.set(m.member, 0); }

  for (const e of expenses) {
    const parts = [...new Set(e.participants)].filter((p) => known.has(p)).sort((a, b) => a - b);
    if (parts.length === 0 || !known.has(e.paid_by)) continue;
    const n = parts.length;
    const share = Math.floor(e.amount / n);
    const extra = e.amount % n;
    const lucky = new Set<number>();
    for (let j = 0; j < extra; j++) lucky.add(parts[(((e.id + j) % n) + n) % n]);
    for (const p of parts) owed.set(p, owed.get(p)! + share + (lucky.has(p) ? 1 : 0));
    paid.set(e.paid_by, paid.get(e.paid_by)! + e.amount);
  }

  const balances: Balance[] = members.map((m) => ({
    member: m.member, name: m.name, paid: paid.get(m.member)!, owed: owed.get(m.member)!, balance: paid.get(m.member)! - owed.get(m.member)!
  }));

  const creditors = balances.filter((b) => b.balance > 0).map((b) => ({ member: b.member, left: b.balance }));
  const debtors = balances.filter((b) => b.balance < 0).map((b) => ({ member: b.member, left: -b.balance }));
  const biggest = (a: { member: number; left: number }, b: { member: number; left: number }) => b.left - a.left || a.member - b.member;
  const payments: Payment[] = [];
  while (creditors.length && debtors.length) {
    creditors.sort(biggest);
    debtors.sort(biggest);
    const c = creditors[0];
    const d = debtors[0];
    const amount = Math.min(c.left, d.left);
    payments.push({ from: d.member, to: c.member, amount });
    c.left -= amount;
    d.left -= amount;
    if (c.left === 0) creditors.shift();
    if (d.left === 0) debtors.shift();
  }
  return { balances, payments };
}

// ---------------------------------------------------------------------------------------------- what was typed
export type Checked<T> = { ok: true; value: T } | { ok: false; field: string; message: string };

const fail = (field: string, detail = field): { ok: false; field: string; message: string } =>
  ({ ok: false, field, message: describeCloudError(new CloudError('invalid', detail)).message });

/** Characters the way the database counts them (an emoji is one, not two). */
const len = (s: string) => [...s].length;

const REAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
export function isRealDate(text: string): boolean {
  const m = REAL_DATE.exec(text);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

export interface TripDraft { title: string; destination: string; start: string; days: number; currency: string; name: string }

export function checkTripDraft(d: TripDraft): Checked<{ title: string; destination: string; start: string | null; days: number; currency: string; name: string }> {
  const title = d.title.trim();
  const destination = d.destination.trim();
  const currency = d.currency.trim();
  const name = d.name.trim();
  const start = d.start.trim();
  if (title === '' || len(title) > L.trip_title_chars) return fail('title', 'trip_title');
  if (!Number.isInteger(d.days) || d.days < 1 || d.days > L.trip_days_max) return fail('days');
  if (start !== '' && !isRealDate(start)) return fail('date');
  if (len(destination) > L.trip_destination_chars) return fail('destination');
  if (len(currency) > L.trip_currency_chars) return fail('currency');
  if (name === '' || len(name) > L.trip_name_chars) return fail('name', 'trip_name');
  return { ok: true, value: { title, destination, start: start === '' ? null : start, days: d.days, currency, name } };
}

export interface ItemDraft { day: number; time: string; what: string; place: string; note: string }

export function checkItemDraft(d: ItemDraft, tripDays: number): Checked<ItemDraft> {
  const time = d.time.trim();
  const what = d.what.trim();
  const place = d.place.trim();
  const note = d.note.trim();
  if (!Number.isInteger(d.day) || d.day < 1 || d.day > tripDays) return fail('day');
  if (time !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return fail('time');
  if (what === '' || len(what) > L.trip_what_chars) return fail('what');
  if (len(place) > L.trip_place_chars) return fail('place');
  if (len(note) > L.trip_note_chars) return fail('note');
  return { ok: true, value: { day: d.day, time, what, place, note } };
}

export function checkExpenseDraft(d: { title: string; amount: string; paidBy: number | null }): Checked<{ title: string; amount: number; paidBy: number }> {
  const title = d.title.trim();
  const amount = d.amount.trim();
  if (title === '' || len(title) > L.trip_expense_title_chars) return fail('title', 'expense_title');
  if (!/^\d{1,10}$/.test(amount) || Number(amount) < 1 || Number(amount) > MAX_TRIP_AMOUNT) return fail('amount');
  if (d.paidBy === null || !Number.isInteger(d.paidBy)) return fail('paid_by');
  return { ok: true, value: { title, amount: Number(amount), paidBy: d.paidBy } };
}

// ---------------------------------------------------------------------------------------------- showing it
const INDIAN = new Set(['', '₹', 'INR', 'Rs', 'Rs.', 'rs']);

/** 1234567 -> "₹12,34,567" (Indian grouping for rupees, ordinary grouping otherwise). */
export function formatMoney(amount: number, currency: string): string {
  const cur = currency.trim();
  const body = Math.abs(amount).toLocaleString(INDIAN.has(cur) ? 'en-IN' : 'en-US');
  const sign = amount < 0 ? '-' : '';
  if (cur === '') return `${sign}${body}`;
  return `${sign}${cur}${[...cur].length > 1 ? ' ' : ''}${body}`;
}

/** The calendar date of day number `day` (1 is the start date), or null when the trip has no start date. */
export function dayDate(start: string | null, day: number): string | null {
  if (!start || !isRealDate(start)) return null;
  const [y, m, d] = start.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + day - 1)).toISOString().slice(0, 10);
}
