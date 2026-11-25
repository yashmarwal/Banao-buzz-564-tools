/**
 * Phase 32: the Trip Planner as database rules on a real Postgres: who can see and change a trip, every limit,
 * money kept as whole units, change detection for the screens that refresh, expiry and deletion.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, owner, ann, ben, stranger;
const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);

before(async () => {
  h = await createDb();
  [owner, ann, ben, stranger] = await Promise.all(['owner', 'ann', 'ben', 'stranger'].map((n) => h.user(n)));
});
after(async () => { await h.close(); });

async function trip(over = {}, user = owner) {
  await h.sql('delete from cloud_trips where owner = $1', [user]);
  const made = await h.rpc(user, 'create_trip', { p_title: 'Goa', p_destination: 'Goa, India', p_start: '2027-01-10', p_days: 3, p_currency: '₹', p_name: 'Asha', ...over });
  return made.code;
}
const view = (user, c, since) => h.rpc(user, 'get_trip', since === undefined ? { p_code: c } : { p_code: c, p_since: since });
const item = (over = {}) => ({ day: 1, time: '09:30', what: 'Beach walk', place: 'Calangute', note: 'Bring water', ...over });

describe('Phase 32 — trips: making and joining', () => {
  it('makes a trip with the maker as its first member and gives back a code', async () => {
    const c = await trip();
    assert.match(c, /^[a-z2-9]{8}$/);
    const t = await view(owner, c);
    assert.equal(t.is_member, true);
    assert.equal(t.is_owner, true);
    assert.deepEqual([t.title, t.destination, t.days, t.currency, t.start_date], ['Goa', 'Goa, India', 3, '₹', '2027-01-10']);
    assert.deepEqual(t.members, [{ member: 0, name: 'Asha' }]);
    assert.equal(t.my_member, 0);
    assert.deepEqual([t.items, t.packing, t.expenses], [[], [], []]);
  });

  it('checks the details: title, days (1 to 10), date, destination, currency and the name shown', async () => {
    await h.sql('delete from cloud_trips where owner = $1', [owner]);
    const bad = (over, detail) => code(h.rpc(owner, 'create_trip', { p_title: 'T', p_destination: '', p_start: null, p_days: 3, p_currency: '', p_name: 'A', ...over }), 'invalid', detail);
    await bad({ p_title: '  ' }, 'title');
    await bad({ p_title: 't'.repeat(81) }, 'title');
    await bad({ p_days: 0 }, 'days');
    await bad({ p_days: 11 }, 'days');
    await bad({ p_days: null }, 'days');
    await bad({ p_start: '10/01/2027' }, 'date');
    await bad({ p_start: '2027-02-30' }, 'date');
    await bad({ p_destination: 'd'.repeat(61) }, 'destination');
    await bad({ p_currency: 'c'.repeat(9) }, 'currency');
    await bad({ p_name: '' }, 'name');
    await bad({ p_name: 'n'.repeat(31) }, 'name');
    assert.ok((await h.rpc(owner, 'create_trip', { p_title: 't'.repeat(80), p_destination: 'd'.repeat(60), p_start: null, p_days: 10, p_currency: 'c'.repeat(8), p_name: 'n'.repeat(30) })).code);
  });

  it('allows two trips per person at a time', async () => {
    await h.sql('delete from cloud_trips where owner = $1', [ann]);
    for (const t of ['One', 'Two']) await h.rpc(ann, 'create_trip', { p_title: t, p_destination: '', p_start: null, p_days: 2, p_currency: '', p_name: 'Ann' });
    await code(h.rpc(ann, 'create_trip', { p_title: 'Three', p_destination: '', p_start: null, p_days: 2, p_currency: '', p_name: 'Ann' }), 'limit_reached', 'trips');
    await h.sql('delete from cloud_trips where owner = $1', [ann]);
  });

  it('seats people in order, remembers a returning member, and stops at ten', async () => {
    const c = await trip();
    assert.equal((await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' })).my_member, 1);
    assert.equal((await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann again' })).my_member, 1);
    assert.equal((await h.rpc(ben, 'join_trip', { p_code: c, p_name: 'Ben' })).my_member, 2);
    assert.deepEqual((await view(owner, c)).members.map((m) => m.name), ['Asha', 'Ann', 'Ben']);
    await h.sql("update cloud.limits set value = 3 where name = 'trip_members'");
    try { await code(h.rpc(stranger, 'join_trip', { p_code: c, p_name: 'Late' }), 'full'); }
    finally { await h.sql("update cloud.limits set value = 10 where name = 'trip_members'"); }
  });

  it('shows someone who is only thinking of joining the headline and nothing of the plans', async () => {
    const c = await trip();
    await h.rpc(owner, 'add_item', { p_code: c, p: item() });
    const peek = await view(stranger, c);
    assert.equal(peek.is_member, false);
    assert.deepEqual(Object.keys(peek).sort(), ['days', 'destination', 'full', 'is_member', 'member_count', 'title']);
    assert.equal(peek.member_count, 1);
    assert.ok(!JSON.stringify(peek).includes('Beach walk'));
  });

  it('does not find a trip that does not exist or has expired, and needs a signed-in person', async () => {
    await code(view(ann, 'zzzzzzzz'), 'not_found');
    await code(h.rpc(ann, 'join_trip', { p_code: 'zzzzzzzz', p_name: 'x' }), 'not_found');
    const c = await trip();
    await h.sql("update cloud_trips set expires_at = now() - interval '1 second' where id = $1", [c]);
    await code(view(owner, c), 'not_found');
    await assert.rejects(h.rpc(null, 'get_trip', { p_code: 'abcdefgh' }), /permission denied/);
    await assert.rejects(h.rpc(null, 'create_trip', { p_title: 'x', p_destination: '', p_start: null, p_days: 1, p_currency: '', p_name: 'x' }), /permission denied/);
  });

  it('only the owner can change the trip\'s details, and the days cannot shrink below a day that has plans', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    await code(h.rpc(ann, 'update_trip', { p_code: c, p: { title: 'Hijacked' } }), 'forbidden');
    const updated = await h.rpc(owner, 'update_trip', { p_code: c, p: { title: 'Goa 2027', days: 5, destination: 'North Goa', start_date: '2027-01-12', currency: '$' } });
    assert.deepEqual([updated.title, updated.days, updated.destination, updated.start_date, updated.currency], ['Goa 2027', 5, 'North Goa', '2027-01-12', '$']);
    await h.rpc(owner, 'add_item', { p_code: c, p: item({ day: 5 }) });
    await code(h.rpc(owner, 'update_trip', { p_code: c, p: { days: 4 } }), 'invalid', 'days');
    await code(h.rpc(owner, 'update_trip', { p_code: c, p: { title: '' } }), 'invalid', 'title');
    assert.equal((await h.rpc(owner, 'update_trip', { p_code: c, p: { start_date: null } })).start_date, null);
  });
});

describe('Phase 32 — trips: the plan', () => {
  it('any member adds, changes and removes plans; strangers cannot touch them', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    const { id } = await h.rpc(ann, 'add_item', { p_code: c, p: item() });
    await code(h.rpc(stranger, 'add_item', { p_code: c, p: item() }), 'forbidden');
    await code(h.rpc(stranger, 'delete_item', { p_code: c, p_id: id }), 'forbidden');
    await h.rpc(owner, 'update_item', { p_code: c, p_id: id, p: item({ what: 'Sunrise swim', time: '', place: '', note: '' }) });
    const t = await view(owner, c);
    assert.deepEqual(t.items, [{ id, day: 1, time: '', what: 'Sunrise swim', place: '', note: '' }]);
    await h.rpc(ann, 'delete_item', { p_code: c, p_id: id });
    assert.deepEqual((await view(owner, c)).items, []);
  });

  it('keeps each day in time order, with items that have no time last', async () => {
    const c = await trip();
    for (const [what, time] of [['Dinner', '19:30'], ['Free time', ''], ['Breakfast', '08:00'], ['Lunch', '13:00']]) await h.rpc(owner, 'add_item', { p_code: c, p: item({ what, time }) });
    await h.rpc(owner, 'add_item', { p_code: c, p: item({ day: 2, what: 'Day two', time: '07:00' }) });
    assert.deepEqual((await view(owner, c)).items.map((i) => i.what), ['Breakfast', 'Lunch', 'Dinner', 'Free time', 'Day two']);
  });

  it('checks every field of a plan', async () => {
    const c = await trip();
    const bad = (over, detail) => code(h.rpc(owner, 'add_item', { p_code: c, p: item(over) }), 'invalid', detail);
    await bad({ day: 0 }, 'day');
    await bad({ day: 4 }, 'day'); // the trip has 3 days
    await bad({ day: 1.5 }, 'day');
    await bad({ time: '9:30' }, 'time');
    await bad({ time: '24:00' }, 'time');
    await bad({ time: '12:60' }, 'time');
    await bad({ what: '  ' }, 'what');
    await bad({ what: 'w'.repeat(81) }, 'what');
    await bad({ place: 'p'.repeat(81) }, 'place');
    await bad({ note: 'n'.repeat(201) }, 'note');
    assert.ok((await h.rpc(owner, 'add_item', { p_code: c, p: item({ what: 'w'.repeat(80), place: 'p'.repeat(80), note: 'n'.repeat(200), time: '23:59' }) })).id);
  });

  it('allows 15 plans a day', async () => {
    const c = await trip();
    for (let i = 0; i < 15; i++) await h.rpc(owner, 'add_item', { p_code: c, p: item({ what: `Plan ${i}` }) });
    await code(h.rpc(owner, 'add_item', { p_code: c, p: item() }), 'limit_reached', 'items');
    assert.ok((await h.rpc(owner, 'add_item', { p_code: c, p: item({ day: 2 }) })).id); // another day has its own 15
  });

  it('will not change or delete a plan in a different trip', async () => {
    const a = await trip({}, owner);
    const b = await trip({ p_title: 'Other' }, ann);
    const { id } = await h.rpc(owner, 'add_item', { p_code: a, p: item() });
    await code(h.rpc(ann, 'delete_item', { p_code: b, p_id: id }), 'not_found');
    await code(h.rpc(ann, 'update_item', { p_code: b, p_id: id, p: item() }), 'not_found');
    assert.equal((await view(owner, a)).items.length, 1);
  });
});

describe('Phase 32 — trips: packing list', () => {
  it('everyone shares one list: add, tick, untick, remove', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    const { id } = await h.rpc(owner, 'add_packing', { p_code: c, p_label: 'Sunscreen' });
    await h.rpc(ann, 'set_packed', { p_code: c, p_id: id, p_done: true });
    assert.deepEqual((await view(owner, c)).packing, [{ id, label: 'Sunscreen', done: true }]);
    await h.rpc(owner, 'set_packed', { p_code: c, p_id: id, p_done: false });
    assert.equal((await view(ann, c)).packing[0].done, false);
    await h.rpc(ann, 'delete_packing', { p_code: c, p_id: id });
    assert.deepEqual((await view(owner, c)).packing, []);
    await code(h.rpc(stranger, 'add_packing', { p_code: c, p_label: 'x' }), 'forbidden');
  });

  it('checks the label and allows 40 things', async () => {
    const c = await trip();
    await code(h.rpc(owner, 'add_packing', { p_code: c, p_label: '   ' }), 'invalid', 'label');
    await code(h.rpc(owner, 'add_packing', { p_code: c, p_label: 'l'.repeat(61) }), 'invalid', 'label');
    for (let i = 0; i < 40; i++) await h.rpc(owner, 'add_packing', { p_code: c, p_label: `Thing ${i}` });
    await code(h.rpc(owner, 'add_packing', { p_code: c, p_label: 'one more' }), 'limit_reached', 'packing');
  });
});

describe('Phase 32 — trips: expenses', () => {
  it('records who paid how much, split between everyone who was in the trip at the time', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    const { id } = await h.rpc(owner, 'add_expense', { p_code: c, p_title: 'Taxi', p_amount: 90000, p_paid_by: 0 });
    await h.rpc(ben, 'join_trip', { p_code: c, p_name: 'Ben' }); // joins after: not part of the taxi
    const t = await view(ben, c);
    assert.deepEqual(t.expenses, [{ id, title: 'Taxi', amount: 90000, paid_by: 0, participants: [0, 1] }]);
  });

  it('keeps money as whole units (paise or cents) and refuses anything else', async () => {
    const c = await trip();
    const bad = (over, detail) => code(h.rpc(owner, 'add_expense', { p_code: c, p_title: 'x', p_amount: 100, p_paid_by: 0, ...over }), 'invalid', detail);
    await bad({ p_amount: 0 }, 'amount');
    await bad({ p_amount: -5 }, 'amount');
    await bad({ p_amount: 10000000000 }, 'amount');
    await bad({ p_amount: null }, 'amount');
    await bad({ p_title: ' ' }, 'title');
    await bad({ p_title: 't'.repeat(61) }, 'title');
    await bad({ p_paid_by: 7 }, 'paid_by');
    await bad({ p_paid_by: null }, 'paid_by');
    await code(h.rpc(owner, 'add_expense', { p_code: c, p_title: 'x', p_amount: '12.5', p_paid_by: 0 }), 'invalid', 'amount');
    assert.ok((await h.rpc(owner, 'add_expense', { p_code: c, p_title: 'x', p_amount: 9999999999, p_paid_by: 0 })).id);
  });

  it('allows 30 expenses, and any member can remove one', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    let last;
    for (let i = 0; i < 30; i++) last = await h.rpc(owner, 'add_expense', { p_code: c, p_title: `E${i}`, p_amount: 100 + i, p_paid_by: i % 2 });
    await code(h.rpc(owner, 'add_expense', { p_code: c, p_title: 'x', p_amount: 1, p_paid_by: 0 }), 'limit_reached', 'expenses');
    await h.rpc(ann, 'delete_expense', { p_code: c, p_id: last.id });
    assert.equal((await view(owner, c)).expenses.length, 29);
    await code(h.rpc(stranger, 'delete_expense', { p_code: c, p_id: last.id }), 'forbidden');
  });

  it('a member cannot leave while they are part of an expense, but can before', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    await h.rpc(ben, 'join_trip', { p_code: c, p_name: 'Ben' });
    await h.rpc(ben, 'leave_trip', { p_code: c });
    assert.deepEqual((await view(owner, c)).members.map((m) => m.name), ['Asha', 'Ann']);
    await h.rpc(owner, 'add_expense', { p_code: c, p_title: 'Dinner', p_amount: 5000, p_paid_by: 0 });
    await code(h.rpc(ann, 'leave_trip', { p_code: c }), 'in_use');
    await code(h.rpc(owner, 'leave_trip', { p_code: c }), 'forbidden'); // the owner deletes the trip instead
    await code(h.rpc(stranger, 'leave_trip', { p_code: c }), 'forbidden');
  });
});

describe('Phase 32 — trips: refreshing, expiring, deleting', () => {
  it('says "unchanged" when nothing has changed since the version you hold, and the new version when something has', async () => {
    const c = await trip();
    const first = await view(owner, c);
    assert.deepEqual(await view(owner, c, first.version), { unchanged: true, version: first.version });
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    const second = await view(owner, c, first.version);
    assert.ok(second.version > first.version);
    assert.equal(second.members.length, 2);
    await h.rpc(ann, 'add_packing', { p_code: c, p_label: 'Hat' });
    assert.ok((await view(owner, c, second.version)).version > second.version);
    assert.equal((await view(owner, c, 999999)).unchanged, undefined, 'a stale or odd number gets the full trip');
  });

  it('every change keeps the trip alive for 60 more days', async () => {
    const c = await trip();
    await h.sql("update cloud_trips set expires_at = now() + interval '1 day' where id = $1", [c]);
    await h.rpc(owner, 'add_packing', { p_code: c, p_label: 'Hat' });
    const [{ days }] = await h.sql("select round(extract(epoch from (expires_at - now())) / 86400)::int as days from cloud_trips where id = $1", [c]);
    assert.equal(days, 60);
  });

  it('lists my trips, whether I made them or joined them', async () => {
    const a = await trip({}, owner);
    await h.sql('delete from cloud_trips where owner = $1', [ben]);
    const b = await trip({ p_title: 'Bens trip' }, ben);
    await h.rpc(owner, 'join_trip', { p_code: b, p_name: 'Asha' });
    const mine = await h.rpc(owner, 'my_trips');
    assert.deepEqual(mine.map((t) => [t.code, t.is_owner]).sort(), [[a, true], [b, false]].sort());
    assert.ok(mine.every((t) => t.title && t.members >= 1));
    assert.deepEqual(await h.rpc(stranger, 'my_trips'), []);
  });

  it('only the owner deletes a trip, and everything in it goes', async () => {
    const c = await trip();
    await h.rpc(ann, 'join_trip', { p_code: c, p_name: 'Ann' });
    await h.rpc(owner, 'add_item', { p_code: c, p: item() });
    await h.rpc(owner, 'add_packing', { p_code: c, p_label: 'Hat' });
    await h.rpc(owner, 'add_expense', { p_code: c, p_title: 'Taxi', p_amount: 100, p_paid_by: 0 });
    await code(h.rpc(ann, 'delete_trip', { p_code: c }), 'forbidden');
    await h.rpc(owner, 'delete_trip', { p_code: c });
    for (const t of ['cloud_trip_members', 'cloud_trip_items', 'cloud_trip_packing', 'cloud_trip_expenses']) {
      assert.equal((await h.sql(`select count(*)::int as n from ${t} where trip_id = $1`, [c]))[0].n, 0, t);
    }
  });

  it('the clean-up job removes expired trips with everything in them, and "delete everything I made" removes my trips and my place in others', async () => {
    const old = await trip();
    await h.rpc(owner, 'add_item', { p_code: old, p: item() });
    await h.sql("update cloud_trips set expires_at = now() - interval '1 minute' where id = $1", [old]);
    await h.sql('select cloud.purge_expired()');
    assert.equal((await h.sql('select count(*)::int as n from cloud_trip_items where trip_id = $1', [old]))[0].n, 0);

    const mine = await trip({}, ann);
    const theirs = await trip({}, owner);
    await h.rpc(ann, 'join_trip', { p_code: theirs, p_name: 'Ann' });
    await h.rpc(ann, 'delete_my_cloud_data');
    assert.equal((await h.sql('select count(*)::int as n from cloud_trips where id = $1', [mine]))[0].n, 0);
    assert.deepEqual((await view(owner, theirs)).members.map((m) => m.name), ['Asha']);
  });

  it('the tables cannot be opened directly', async () => {
    for (const t of ['cloud_trips', 'cloud_trip_members', 'cloud_trip_items', 'cloud_trip_packing', 'cloud_trip_expenses']) {
      await assert.rejects(h.sqlAs(ann, `select * from ${t}`), /permission denied/, t);
      await assert.rejects(h.sqlAs(null, `select * from ${t}`), /permission denied/, t);
    }
  });
});
