/**
 * Phase 24: Polls, as database rules on a real Postgres: 2 to 6 options, one vote each (changeable until closed),
 * results only for people who voted or own the poll, no identities anywhere, expiry and deletion.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, owner, alice, bob, carol;
const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);

before(async () => {
  h = await createDb();
  owner = await h.user('owner'); alice = await h.user('alice'); bob = await h.user('bob'); carol = await h.user('carol');
});
after(async () => { await h.close(); });

async function newPoll(user = owner, question = 'Pizza or pasta?', options = ['Pizza', 'Pasta'], keep = false) {
  if (!keep) await h.sql('delete from cloud_polls where owner = $1', [user]);
  return (await h.rpc(user, 'create_poll', { p_question: question, p_options: options })).id;
}

describe('Phase 24 — polls: making one', () => {
  it('makes a poll with 2 to 6 options and gives back a link code', async () => {
    assert.match(await newPoll(owner, 'Two', ['a', 'b']), /^[a-z2-9]{8}$/);
    assert.match(await newPoll(owner, 'Six', ['1', '2', '3', '4', '5', '6']), /^[a-z2-9]{8}$/);
  });

  it('refuses 1 option, 7 options, blank or long options, duplicates, a blank or long question, and wrong shapes', async () => {
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: ['only'] }), 'invalid', 'poll_options');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: ['1', '2', '3', '4', '5', '6', '7'] }), 'invalid', 'poll_options');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: ['a', '   '] }), 'invalid', 'poll_option');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: ['a', 'b'.repeat(61)] }), 'invalid', 'poll_option');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: ['Same', ' same '] }), 'invalid', 'poll_option');
    await code(h.rpc(bob, 'create_poll', { p_question: '  ', p_options: ['a', 'b'] }), 'invalid', 'poll_question');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q'.repeat(141), p_options: ['a', 'b'] }), 'invalid', 'poll_question');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: '"nope"' }), 'invalid', 'poll_options');
    await code(h.rpc(bob, 'create_poll', { p_question: 'q', p_options: [1, 2] }), 'invalid', 'poll_option');
    await h.rpc(bob, 'create_poll', { p_question: 'q'.repeat(140), p_options: ['a'.repeat(60), 'b'] }); // exactly at the limits
  });

  it('allows three polls per person at a time', async () => {
    const dana = await h.user('dana');
    for (let i = 0; i < 3; i++) await newPoll(dana, `Poll ${i}`, ['a', 'b'], true);
    await code(h.rpc(dana, 'create_poll', { p_question: 'Four', p_options: ['a', 'b'] }), 'limit_reached', 'polls');
  });

  it('needs a signed-in person', async () => {
    await assert.rejects(h.rpc(null, 'create_poll', { p_question: 'q', p_options: ['a', 'b'] }), /permission denied/);
  });
});

describe('Phase 24 — polls: voting and seeing results', () => {
  it('hides the results from someone who has not voted, and shows them to the owner', async () => {
    const id = await newPoll();
    const before = await h.rpc(alice, 'get_poll', { p_id: id });
    assert.equal(before.results, null);
    assert.equal(before.my_vote, null);
    assert.equal(before.is_owner, false);
    assert.deepEqual(before.options, ['Pizza', 'Pasta']);
    const asOwner = await h.rpc(owner, 'get_poll', { p_id: id });
    assert.deepEqual(asOwner.results, { counts: [0, 0], total: 0 });
    assert.equal(asOwner.is_owner, true);
  });

  it('counts votes, shows results to voters, and remembers my choice', async () => {
    const id = await newPoll();
    await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
    await h.rpc(bob, 'vote', { p_id: id, p_option: 1 });
    await h.rpc(carol, 'vote', { p_id: id, p_option: 1 });
    const seen = await h.rpc(alice, 'get_poll', { p_id: id });
    assert.deepEqual(seen.results, { counts: [1, 2], total: 3 });
    assert.equal(seen.my_vote, 0);
    assert.equal((await h.rpc(bob, 'get_poll', { p_id: id })).my_vote, 1);
  });

  it('one vote each: voting again changes the vote, it never adds one', async () => {
    const id = await newPoll();
    await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
    const changed = await h.rpc(alice, 'vote', { p_id: id, p_option: 1 });
    assert.deepEqual(changed.results, { counts: [0, 1], total: 1 });
    assert.equal(changed.my_vote, 1);
    await h.rpc(alice, 'vote', { p_id: id, p_option: 1 });
    assert.equal((await h.rpc(owner, 'get_poll', { p_id: id })).results.total, 1);
  });

  it('refuses an option that does not exist', async () => {
    const id = await newPoll();
    await code(h.rpc(alice, 'vote', { p_id: id, p_option: 2 }), 'invalid', 'poll_option');
    await code(h.rpc(alice, 'vote', { p_id: id, p_option: -1 }), 'invalid', 'poll_option');
    await code(h.rpc(alice, 'vote', { p_id: id, p_option: null }), 'invalid', 'poll_option');
  });

  it('lets the owner vote too', async () => {
    const id = await newPoll();
    const result = await h.rpc(owner, 'vote', { p_id: id, p_option: 1 });
    assert.deepEqual(result.results, { counts: [0, 1], total: 1 });
  });

  it('a closed poll takes no votes and no changes, and shows its results to everyone', async () => {
    const id = await newPoll();
    await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
    await h.rpc(owner, 'close_poll', { p_id: id, p_closed: true });
    await code(h.rpc(bob, 'vote', { p_id: id, p_option: 1 }), 'closed');
    await code(h.rpc(alice, 'vote', { p_id: id, p_option: 1 }), 'closed');
    const seenByBob = await h.rpc(bob, 'get_poll', { p_id: id });
    assert.deepEqual(seenByBob.results, { counts: [1, 0], total: 1 });
    assert.equal(seenByBob.status, 'closed');
    await h.rpc(owner, 'close_poll', { p_id: id, p_closed: false });
    await h.rpc(bob, 'vote', { p_id: id, p_option: 1 });
  });

  it('stops at the vote limit, but still lets someone who already voted change theirs', async () => {
    const id = await newPoll(owner, 'Small', ['a', 'b']);
    await h.sql("update cloud.limits set value = 2 where name = 'poll_votes'");
    try {
      await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
      await h.rpc(bob, 'vote', { p_id: id, p_option: 0 });
      await code(h.rpc(carol, 'vote', { p_id: id, p_option: 1 }), 'full');
      const changed = await h.rpc(bob, 'vote', { p_id: id, p_option: 1 });
      assert.deepEqual(changed.results, { counts: [1, 1], total: 2 });
    } finally {
      await h.sql("update cloud.limits set value = 500 where name = 'poll_votes'");
    }
  });

  it('does not find a poll that does not exist or has expired', async () => {
    await code(h.rpc(alice, 'get_poll', { p_id: 'zzzzzzzz' }), 'not_found');
    await code(h.rpc(alice, 'vote', { p_id: 'zzzzzzzz', p_option: 0 }), 'not_found');
    const id = await newPoll(bob, 'Old', ['a', 'b']);
    await h.sql("update cloud_polls set expires_at = now() - interval '1 second' where id = $1", [id]);
    await code(h.rpc(alice, 'get_poll', { p_id: id }), 'not_found');
    await code(h.rpc(alice, 'vote', { p_id: id, p_option: 0 }), 'not_found');
  });

  it('never says who voted for what', async () => {
    const id = await newPoll();
    await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
    await h.rpc(bob, 'vote', { p_id: id, p_option: 1 });
    const raw = JSON.stringify([await h.rpc(owner, 'get_poll', { p_id: id }), await h.rpc(alice, 'get_poll', { p_id: id }), await h.rpc(owner, 'my_polls')]);
    for (const who of [alice, bob, owner]) assert.ok(!raw.includes(who), 'an account id leaked');
    assert.ok(!/alice@|bob@/.test(raw), 'an email leaked');
  });

  it('needs a signed-in person', async () => {
    await assert.rejects(h.rpc(null, 'get_poll', { p_id: 'zzzzzzzz' }), /permission denied/);
    await assert.rejects(h.rpc(null, 'vote', { p_id: 'zzzzzzzz', p_option: 0 }), /permission denied/);
  });
});

describe('Phase 24 — polls: looking after them', () => {
  it('lists only my polls with their vote totals', async () => {
    const erin = await h.user('erin');
    const id = await newPoll(erin, 'Mine', ['a', 'b']);
    await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
    const mine = await h.rpc(erin, 'my_polls');
    assert.equal(mine.length, 1);
    assert.equal(mine[0].id, id);
    assert.equal(mine[0].total_votes, 1);
    assert.equal(mine[0].status, 'open');
    assert.deepEqual(await h.rpc(bob, 'my_polls').then((r) => r.filter((p) => p.id === id)), []);
  });

  it('only the owner can close or delete; deleting takes the votes with it', async () => {
    const id = await newPoll();
    await h.rpc(alice, 'vote', { p_id: id, p_option: 0 });
    await code(h.rpc(alice, 'close_poll', { p_id: id, p_closed: true }), 'forbidden');
    await code(h.rpc(alice, 'delete_poll', { p_id: id }), 'forbidden');
    await h.rpc(owner, 'delete_poll', { p_id: id });
    await code(h.rpc(owner, 'get_poll', { p_id: id }), 'not_found');
    assert.equal((await h.sql('select count(*)::int as n from cloud_poll_votes where poll_id = $1', [id]))[0].n, 0);
  });

  it('polls last 7 days, and the clean-up job removes expired polls with their votes', async () => {
    const old = await newPoll(), fresh = await newPoll(owner, 'Fresh', ['a', 'b'], true);
    const [{ days }] = await h.sql("select round(extract(epoch from (expires_at - created_at)) / 86400)::int as days from cloud_polls where id = $1", [fresh]);
    assert.equal(days, 7);
    await h.rpc(alice, 'vote', { p_id: old, p_option: 0 });
    await h.sql("update cloud_polls set expires_at = now() - interval '1 minute' where id = $1", [old]);
    await h.sql('select cloud.purge_expired()');
    assert.equal((await h.sql('select count(*)::int as n from cloud_polls where id = $1', [old]))[0].n, 0);
    assert.equal((await h.sql('select count(*)::int as n from cloud_poll_votes where poll_id = $1', [old]))[0].n, 0);
    assert.equal((await h.sql('select count(*)::int as n from cloud_polls where id = $1', [fresh]))[0].n, 1);
  });

  it('"delete everything I made" removes my polls and my votes in other people\'s polls', async () => {
    const fay = await h.user('fay'), gus = await h.user('gus');
    const mine = await newPoll(fay, 'Fay poll', ['a', 'b']);
    const theirs = await newPoll(gus, 'Gus poll', ['a', 'b']);
    await h.rpc(fay, 'vote', { p_id: theirs, p_option: 1 });
    await h.rpc(fay, 'delete_my_cloud_data');
    assert.equal((await h.sql('select count(*)::int as n from cloud_polls where id = $1', [mine]))[0].n, 0);
    assert.equal((await h.rpc(gus, 'get_poll', { p_id: theirs })).results.total, 0);
  });

  it('the tables cannot be opened directly', async () => {
    await assert.rejects(h.sqlAs(alice, 'select * from cloud_polls'), /permission denied/);
    await assert.rejects(h.sqlAs(alice, 'select * from cloud_poll_votes'), /permission denied/);
    await assert.rejects(h.sqlAs(null, 'select * from cloud_polls'), /permission denied/);
  });
});
