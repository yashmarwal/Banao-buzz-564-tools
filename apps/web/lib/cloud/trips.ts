import { callCloud } from './rpc';
import { CloudError, toCloudError } from './errors';
import type { ItemDraft, TripExpense, TripMember } from './trip-rules';

export { checkTripDraft, checkItemDraft, checkExpenseDraft, splitExpenses, formatMoney, dayDate } from './trip-rules';
export type { TripMember, TripExpense } from './trip-rules';

export interface TripItem { id: number; day: number; time: string; what: string; place: string; note: string }
export interface PackingItem { id: number; label: string; done: boolean }
export interface TripFull {
  is_member: true; code: string; title: string; destination: string; start_date: string | null; days: number; currency: string;
  version: number; expires_at: string; is_owner: boolean; my_member: number;
  members: TripMember[]; items: TripItem[]; packing: PackingItem[]; expenses: TripExpense[];
}
/** What someone who only has the invite code is allowed to see. */
export interface TripPeek { is_member: false; title: string; destination: string; days: number; member_count: number; full: boolean }
export interface TripUnchanged { unchanged: true; version: number }
export interface MyTrip { code: string; title: string; destination: string; days: number; start_date: string | null; is_owner: boolean; expires_at: string; members: number }

/** The database names a problem by the field ("title", "name"); on this screen those fields have their own wording. */
const rename = (map: Record<string, string>) => (e: unknown): never => {
  const err = toCloudError(e);
  throw err.code === 'invalid' && err.detail && map[err.detail] ? new CloudError('invalid', map[err.detail]) : err;
};
const forTrip = rename({ title: 'trip_title', name: 'trip_name' });
const forExpense = rename({ title: 'expense_title' });

export const trips = {
  create: (v: { title: string; destination: string; start: string | null; days: number; currency: string; name: string }) =>
    callCloud<{ code: string }>('create_trip', { p_title: v.title, p_destination: v.destination, p_start: v.start ?? '', p_days: v.days, p_currency: v.currency, p_name: v.name }).catch(forTrip),
  get: (code: string, since?: number | null) => callCloud<TripFull | TripPeek | TripUnchanged>('get_trip', { p_code: code, p_since: since ?? null }),
  join: (code: string, name: string) => callCloud<TripFull>('join_trip', { p_code: code, p_name: name }).catch(forTrip),
  update: (code: string, patch: Partial<{ title: string; destination: string; start_date: string; days: number; currency: string }>) =>
    callCloud<TripFull>('update_trip', { p_code: code, p: patch }).catch(forTrip),
  remove: (code: string) => callCloud<{ ok: true }>('delete_trip', { p_code: code }),
  leave: (code: string) => callCloud<{ ok: true }>('leave_trip', { p_code: code }),
  mine: () => callCloud<MyTrip[]>('my_trips'),

  addItem: (code: string, item: ItemDraft) => callCloud<{ id: number }>('add_item', { p_code: code, p: item }),
  updateItem: (code: string, id: number, item: ItemDraft) => callCloud<{ ok: true }>('update_item', { p_code: code, p_id: id, p: item }),
  deleteItem: (code: string, id: number) => callCloud<{ ok: true }>('delete_item', { p_code: code, p_id: id }),

  addPacking: (code: string, label: string) => callCloud<{ id: number }>('add_packing', { p_code: code, p_label: label }),
  setPacked: (code: string, id: number, done: boolean) => callCloud<{ ok: true }>('set_packed', { p_code: code, p_id: id, p_done: done }),
  deletePacking: (code: string, id: number) => callCloud<{ ok: true }>('delete_packing', { p_code: code, p_id: id }),

  addExpense: (code: string, title: string, amount: number, paidBy: number) =>
    callCloud<{ id: number }>('add_expense', { p_code: code, p_title: title, p_amount: amount, p_paid_by: paidBy }).catch(forExpense),
  deleteExpense: (code: string, id: number) => callCloud<{ ok: true }>('delete_expense', { p_code: code, p_id: id })
};

export const isFull = (t: TripFull | TripPeek | TripUnchanged): t is TripFull => (t as TripFull).is_member === true;
export const isPeek = (t: TripFull | TripPeek | TripUnchanged): t is TripPeek => (t as TripPeek).is_member === false;
