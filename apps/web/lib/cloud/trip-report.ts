import type { TripPlanReport } from '@banao/tool-engines';
import { dayDate, formatMoney, splitExpenses } from './trip-rules';
import type { TripFull } from './trips';

/**
 * A trip as the plain report data the PDF builder takes: the days in order with their plans sorted by time, the packing
 * list, the money (each expense, the total, and who pays whom). Money uses the trip's currency, like the screen does.
 */
export function tripPlanData(trip: TripFull): TripPlanReport {
  const names = new Map(trip.members.map((m) => [m.member, m.name]));
  const nameOf = (member: number) => names.get(member) ?? 'Someone';
  const money = (amount: number) => formatMoney(amount, trip.currency);

  // "Mon 20 Dec 2027": the way a plan reads on paper, not the database's ISO date
  const pretty = (iso: string | null): string | null =>
    iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace(',', '') : null;

  const first = pretty(trip.start_date ? dayDate(trip.start_date, 1) : null);
  const last = pretty(trip.start_date ? dayDate(trip.start_date, trip.days) : null);
  const dateRange = first && last ? (first === last ? first : `${first} to ${last}`) : null;

  const plan = Array.from({ length: trip.days }, (_, i) => i + 1).map((day) => ({
    day,
    date: pretty(dayDate(trip.start_date, day)),
    items: trip.items
      .filter((item) => item.day === day)
      .sort((a, b) => a.time.localeCompare(b.time))
      .map((item) => ({ time: item.time, what: item.what, place: item.place, note: item.note }))
  }));

  const { payments } = splitExpenses(trip.members, trip.expenses);
  const spent = trip.expenses.reduce((sum, e) => sum + e.amount, 0);

  return {
    title: trip.title,
    destination: trip.destination,
    code: trip.code,
    currency: trip.currency,
    dateRange,
    days: trip.days,
    travellers: trip.members.map((m) => m.name),
    plan,
    packing: trip.packing.map((p) => ({ label: p.label, done: p.done })),
    expenses: trip.expenses.map((e) => ({
      title: e.title,
      amount: money(e.amount),
      paidBy: nameOf(e.paid_by),
      sharedBy: e.participants.length
    })),
    total: trip.expenses.length ? money(spent) : null,
    settlements: payments.map((p) => `${nameOf(p.from)} pays ${nameOf(p.to)} ${money(p.amount)}`)
  };
}
