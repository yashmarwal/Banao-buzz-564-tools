/**
 * Phase 38: deleting your account removes you completely, and only you. After it, nothing in the database refers to
 * the person any more (found by looking at every uuid column, so a table added later is covered too), their star is
 * out of the count, other people's things are untouched, and it cannot be done by anyone else or by mistake.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);
const CONFIRM = 'delete my account';

/** How many rows in the whole database mention this person, in any uuid column. */
async function mentions(id) {
  const cols = await h.sql(`select table_schema, table_name, column_name from information_schema.columns where table_schema in ('public', 'cloud', 'auth') and data_type = 'uuid'`);
  let total = 0;
  const where = [];
  for (const c of cols) {
    const n = (await h.sql(`select count(*)::int as n from "${c.table_schema}"."${c.table_name}" where "${c.column_name}" = $1`, [id]))[0].n;
    if (n > 0) { total += n; where.push(`${c.table_schema}.${c.table_name}.${c.column_name}=${n}`); }
  }
  return { total, where };
}

async function fillAccount(name) {
  const id = await h.user(name);
  await h.rpc(id, 'save_landing', { p: { slug: `shop-${name}`, name: 'Shop', tagline: 't', description: 'd', email: 'a@b.co', whatsapp: '' } });
  await h.rpc(id, 'set_landing_live', { p_live: true });
  await h.rpc(id, 'submit_review', { p_stars: 4 });
  await h.rpc(id, 'create_form', { p_title: 'F', p_questions: [{ q: 'Q?', kind: 'short' }] });
  await h.rpc(id, 'create_poll', { p_question: 'P?', p_options: ['a', 'b'] });
  await h.rpc(id, 'create_trip', { p_title: 'Trip', p_destination: '', p_start: '', p_days: 2, p_currency: '', p_name: name });
  await h.rpc(id, 'create_room', { p_game: 'tictactoe', p_max: 2, p_name: name });
  return id;
}

describe('Phase 38 — deleting your own account', () => {
  it('removes the profile and everything made, leaves no trace, and takes the star out of the count', async () => {
    const id = await fillAccount('leaver');
    const before = (await h.sql('select total::int as t from reviews where stars = 4'))[0].t;
    assert.ok((await mentions(id)).total > 5);

    assert.deepEqual(await h.rpc(id, 'delete_my_account', { p_confirm: CONFIRM }), { ok: true });

    const left = await mentions(id);
    assert.deepEqual(left.where, [], 'rows that still mention the deleted person');
    assert.equal((await h.sql('select count(*)::int as n from auth.users where id = $1', [id]))[0].n, 0);
    assert.equal((await h.sql('select total::int as t from reviews where stars = 4'))[0].t, before - 1);
    assert.equal((await h.sql('select coalesce(sum(total),0)::int as n from reviews'))[0].n, (await h.sql('select count(*)::int as n from profiles where review_stars is not null'))[0].n);
    assert.equal(await h.rpc(null, 'get_landing', { p_slug: 'shop-leaver' }).catch((e) => e.message), 'not_found');
  });

  it('leaves everyone else\'s things exactly as they were', async () => {
    const stay = await fillAccount('stayer');
    const gone = await fillAccount('goner');
    const before = await mentions(stay);
    await h.rpc(gone, 'delete_my_account', { p_confirm: CONFIRM });
    assert.deepEqual(await mentions(stay), before);
    assert.equal((await h.rpc(null, 'get_landing', { p_slug: 'shop-stayer' })).name, 'Shop');
  });

  it('takes you out of other people\'s forms, polls and trips, without deleting what they made', async () => {
    const owner = await h.user('host-of-all');
    const guest = await h.user('guest-of-all');
    const form = (await h.rpc(owner, 'create_form', { p_title: 'Survey', p_questions: [{ q: 'Q?', kind: 'short' }] })).id;
    const poll = (await h.rpc(owner, 'create_poll', { p_question: 'P?', p_options: ['a', 'b'] })).id;
    const trip = (await h.rpc(owner, 'create_trip', { p_title: 'Trip', p_destination: '', p_start: '', p_days: 1, p_currency: '', p_name: 'Host' })).code;
    await h.rpc(guest, 'submit_form_answers', { p_id: form, p_answers: ['hello'] });
    await h.rpc(guest, 'vote', { p_id: poll, p_option: 1 });
    await h.rpc(guest, 'join_trip', { p_code: trip, p_name: 'Guest' });
    await h.rpc(guest, 'delete_my_account', { p_confirm: CONFIRM });
    assert.equal((await h.rpc(owner, 'get_poll', { p_id: poll })).results.total, 0, 'the vote left with the voter');
    assert.equal((await h.rpc(owner, 'get_trip', { p_code: trip })).members.length, 1);
    assert.equal((await h.sql('select count(*)::int as n from cloud_form_answers where form_id = $1', [form]))[0].n, 0);
    assert.ok(await h.rpc(owner, 'get_form', { p_id: form }), 'the form itself is still there');
  });

  it('needs the exact confirmation, so it cannot happen by a stray call', async () => {
    const id = await h.user('careful');
    for (const bad of ['', 'yes', 'DELETE', 'delete my account ', null]) await code(h.rpc(id, 'delete_my_account', { p_confirm: bad }), 'invalid', 'confirm');
    assert.equal((await h.sql('select count(*)::int as n from auth.users where id = $1', [id]))[0].n, 1);
  });

  it('is only for signed-in people, and only ever deletes the caller', async () => {
    await assert.rejects(h.rpc(null, 'delete_my_account', { p_confirm: CONFIRM }), /permission denied|not_signed_in/);
    const a = await h.user('keep-a');
    const b = await h.user('delete-b');
    await h.rpc(b, 'delete_my_account', { p_confirm: CONFIRM });
    assert.equal((await h.sql('select count(*)::int as n from auth.users where id = $1', [a]))[0].n, 1);
  });

  it('a person cannot be revived by calling again: the account is simply gone', async () => {
    const id = await h.user('twice');
    await h.rpc(id, 'delete_my_account', { p_confirm: CONFIRM });
    await assert.rejects(h.rpc(id, 'submit_review', { p_stars: 5 }), (e) => ['not_found', 'not_signed_in'].includes(e.message));
    assert.equal((await mentions(id)).total, 0);
  });
});
