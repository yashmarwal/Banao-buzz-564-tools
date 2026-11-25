/**
 * Phase 22: Forms, tested as the database rules themselves (real Postgres): limits, one answer each,
 * the owner never learns who answered, closing, expiry, deletion.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, owner, alice, bob;
const q = (text, kind = 'short') => ({ q: text, kind });
const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');
const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);

before(async () => {
  h = await createDb();
  owner = await h.user('owner'); alice = await h.user('alice'); bob = await h.user('bob');
});
after(async () => { await h.close(); });

// Makes a form. Clears that person's earlier forms first (the limit is three at a time) unless a test needs them kept.
async function newForm(user = owner, title = 'Feedback', questions = [q('Your name?'), q('What did you think?', 'long')], keep = false) {
  if (!keep) await h.sql('delete from cloud_forms where owner = $1', [user]);
  return (await h.rpc(user, 'create_form', { p_title: title, p_questions: questions })).id;
}

describe('Phase 22 — forms: making one', () => {
  it('makes a form and gives back a short link code', async () => {
    const id = await newForm();
    assert.match(id, /^[a-z2-9]{8}$/);
  });

  it('allows up to 10 questions and no more', async () => {
    const ten = Array.from({ length: 10 }, (_, i) => q(`Question ${i + 1}`));
    assert.match(await newForm(alice, 'Ten', ten), /^[a-z2-9]{8}$/);
    await code(h.rpc(bob, 'create_form', { p_title: 'Eleven', p_questions: [...ten, q('one too many')] }), 'invalid', 'questions');
  });

  it('refuses a form with no questions, a blank question, an unknown kind, a long question or a bad title', async () => {
    await code(h.rpc(bob, 'create_form', { p_title: 'x', p_questions: [] }), 'invalid', 'questions');
    await code(h.rpc(bob, 'create_form', { p_title: 'x', p_questions: [q('   ')] }), 'invalid', 'question');
    await code(h.rpc(bob, 'create_form', { p_title: 'x', p_questions: [{ q: 'ok', kind: 'file' }] }), 'invalid', 'question');
    await code(h.rpc(bob, 'create_form', { p_title: 'x', p_questions: [q('a'.repeat(141))] }), 'invalid', 'question');
    await code(h.rpc(bob, 'create_form', { p_title: '', p_questions: [q('ok')] }), 'invalid', 'title');
    await code(h.rpc(bob, 'create_form', { p_title: 'x'.repeat(81), p_questions: [q('ok')] }), 'invalid', 'title');
    await code(h.rpc(bob, 'create_form', { p_title: 'x', p_questions: '"not a list"' }), 'invalid', 'questions');
  });

  it('allows three forms per person at a time', async () => {
    const dana = await h.user('dana');
    for (let i = 0; i < 3; i++) await newForm(dana, `Form ${i}`, undefined, true);
    await code(h.rpc(dana, 'create_form', { p_title: 'Four', p_questions: [q('ok')] }), 'limit_reached', 'forms');
  });

  it('needs a signed-in person', async () => {
    await assert.rejects(h.rpc(null, 'create_form', { p_title: 'x', p_questions: [q('ok')] }), /permission denied/);
  });
});

describe('Phase 22 — forms: seeing one', () => {
  it('shows the form to anyone signed in, with who owns it, and answer counts only to the owner', async () => {
    const id = await newForm();
    const asOwner = await h.rpc(owner, 'get_form', { p_id: id });
    const asAlice = await h.rpc(alice, 'get_form', { p_id: id });
    assert.equal(asOwner.is_owner, true);
    assert.equal(asAlice.is_owner, false);
    assert.equal(asOwner.answer_count, 0);
    assert.equal(asAlice.answer_count, undefined, 'a respondent is not told how many answered');
    assert.deepEqual(asAlice.questions, [q('Your name?'), q('What did you think?', 'long')]);
    assert.equal(asAlice.answered, false);
  });

  it('does not find a form that does not exist or has expired', async () => {
    await code(h.rpc(alice, 'get_form', { p_id: 'zzzzzzzz' }), 'not_found');
    const id = await newForm(bob, 'Old');
    await h.sql("update cloud_forms set expires_at = now() - interval '1 second' where id = $1", [id]);
    await code(h.rpc(alice, 'get_form', { p_id: id }), 'not_found');
  });

  it('needs a signed-in person', async () => {
    await assert.rejects(h.rpc(null, 'get_form', { p_id: 'zzzzzzzz' }), /permission denied/);
  });
});

describe('Phase 22 — forms: answering', () => {
  it('takes one answer per person and says so after', async () => {
    const id = await newForm();
    await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice', 'Loved it'] });
    assert.equal((await h.rpc(alice, 'get_form', { p_id: id })).answered, true);
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice again', 'Twice'] }), 'already_done');
    await h.rpc(bob, 'submit_form_answers', { p_id: id, p_answers: ['Bob', 'Fine'] });
    assert.equal((await h.rpc(owner, 'get_form', { p_id: id })).answer_count, 2);
  });

  it('refuses the wrong number of answers, blanks, and answers that are too long', async () => {
    const id = await newForm();
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['only one'] }), 'invalid', 'answers');
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice', '   '] }), 'invalid', 'answer');
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['x'.repeat(101), 'ok'] }), 'invalid', 'answer');
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice', words(51)] }), 'invalid', 'answer');
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice', 'y'.repeat(401)] }), 'invalid', 'answer');
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice', 5] }), 'invalid', 'answer');
    // exactly at the limits is fine
    await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['x'.repeat(100), words(50)] });
  });

  it('does not let owners answer their own form, or anyone answer a closed one', async () => {
    const id = await newForm();
    await code(h.rpc(owner, 'submit_form_answers', { p_id: id, p_answers: ['me', 'myself'] }), 'own_form');
    await h.rpc(owner, 'close_form', { p_id: id, p_closed: true });
    await code(h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['a', 'b'] }), 'closed');
    await h.rpc(owner, 'close_form', { p_id: id, p_closed: false });
    await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['a', 'b'] });
  });

  it('stops taking answers when the form is full', async () => {
    const id = await newForm(bob, 'Small');
    await h.sql("update cloud.limits set value = 2 where name = 'form_answers'");
    try {
      await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['a', 'b'] });
      await h.rpc(owner, 'submit_form_answers', { p_id: id, p_answers: ['c', 'd'] });
      const carol = await h.user('carol');
      await code(h.rpc(carol, 'submit_form_answers', { p_id: id, p_answers: ['e', 'f'] }), 'full');
    } finally {
      await h.sql("update cloud.limits set value = 100 where name = 'form_answers'");
    }
  });

  it('does not take answers to a form that has expired or does not exist', async () => {
    await code(h.rpc(alice, 'submit_form_answers', { p_id: 'zzzzzzzz', p_answers: ['a', 'b'] }), 'not_found');
  });
});

describe('Phase 22 — forms: the owner reads the answers', () => {
  it('gives the owner every answer in order, with no name or account id anywhere', async () => {
    const id = await newForm();
    await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['Alice', 'Great'] });
    await h.rpc(bob, 'submit_form_answers', { p_id: id, p_answers: ['Bob', 'Okay'] });
    const result = await h.rpc(owner, 'get_form_answers', { p_id: id });
    assert.equal(result.answers.length, 2);
    assert.deepEqual(result.answers.map((a) => a.a), [['Alice', 'Great'], ['Bob', 'Okay']]);
    assert.deepEqual(result.answers.map((a) => a.n), [1, 2]);
    const raw = JSON.stringify(result);
    for (const who of [alice, bob, owner]) assert.ok(!raw.includes(who), 'an account id leaked');
    assert.ok(!/alice@|bob@/.test(raw), 'an email leaked');
  });

  it('is for the owner only', async () => {
    const id = await newForm();
    await code(h.rpc(alice, 'get_form_answers', { p_id: id }), 'forbidden');
    await code(h.rpc(owner, 'get_form_answers', { p_id: 'zzzzzzzz' }), 'not_found');
  });
});

describe('Phase 22 — forms: tidying', () => {
  it('lists only my forms, with how many answered', async () => {
    const erin = await h.user('erin');
    const id = await newForm(erin, 'Mine');
    await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['a', 'b'] });
    const mine = await h.rpc(erin, 'my_forms');
    assert.equal(mine.length, 1);
    assert.equal(mine[0].id, id);
    assert.equal(mine[0].answer_count, 1);
    assert.equal(mine[0].status, 'open');
    assert.ok(mine[0].expires_at);
  });

  it('only the owner can close or delete, and deleting takes the answers with it', async () => {
    const id = await newForm();
    await h.rpc(alice, 'submit_form_answers', { p_id: id, p_answers: ['a', 'b'] });
    await code(h.rpc(alice, 'close_form', { p_id: id, p_closed: true }), 'forbidden');
    await code(h.rpc(alice, 'delete_form', { p_id: id }), 'forbidden');
    await h.rpc(owner, 'delete_form', { p_id: id });
    await code(h.rpc(owner, 'get_form', { p_id: id }), 'not_found');
    assert.equal((await h.sql('select count(*)::int as n from cloud_form_answers where form_id = $1', [id]))[0].n, 0);
  });

  it('the clean-up job deletes expired forms and their answers, and keeps the rest', async () => {
    const old = await newForm(), fresh = await newForm(owner, 'Fresh', undefined, true);
    await h.rpc(alice, 'submit_form_answers', { p_id: old, p_answers: ['a', 'b'] });
    await h.sql("update cloud_forms set expires_at = now() - interval '1 minute' where id = $1", [old]);
    await h.sql('select cloud.purge_expired()');
    assert.equal((await h.sql('select count(*)::int as n from cloud_forms where id = $1', [old]))[0].n, 0);
    assert.equal((await h.sql('select count(*)::int as n from cloud_form_answers where form_id = $1', [old]))[0].n, 0);
    assert.equal((await h.sql('select count(*)::int as n from cloud_forms where id = $1', [fresh]))[0].n, 1);
  });

  it('forms last 14 days', async () => {
    const id = await newForm();
    const [{ days }] = await h.sql("select round(extract(epoch from (expires_at - created_at)) / 86400)::int as days from cloud_forms where id = $1", [id]);
    assert.equal(days, 14);
  });

  it('"delete everything I made" removes my forms and the answers I gave to other people\'s forms', async () => {
    const fay = await h.user('fay'), gus = await h.user('gus');
    const mine = await newForm(fay, 'Fay form');
    const theirs = await newForm(gus, 'Gus form');
    await h.rpc(fay, 'submit_form_answers', { p_id: theirs, p_answers: ['a', 'b'] });
    await h.rpc(fay, 'delete_my_cloud_data');
    assert.equal((await h.sql('select count(*)::int as n from cloud_forms where id = $1', [mine]))[0].n, 0);
    assert.equal((await h.rpc(gus, 'get_form', { p_id: theirs })).answer_count, 0);
  });

  it('the tables cannot be opened directly, only through the functions', async () => {
    await assert.rejects(h.sqlAs(alice, 'select * from cloud_forms'), /permission denied/);
    await assert.rejects(h.sqlAs(alice, 'select * from cloud_form_answers'), /permission denied/);
    await assert.rejects(h.sqlAs(alice, "insert into cloud_forms (owner, title, questions) values (null, 'x', '[]')"), /permission denied/);
    await assert.rejects(h.sqlAs(null, 'select * from cloud_forms'), /permission denied/);
  });
});
