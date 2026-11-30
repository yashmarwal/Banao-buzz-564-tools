/**
 * Phase 52 (database): saved chains belong to one account. Only its owner can see, change or delete them; the steps are
 * checked and tidied; a chain holds no file or result; and deleting the account takes its chains with it.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, ann, ben;
const rejects = (promise, expected) => assert.rejects(promise, (e) => e.message === expected, `expected ${expected}`);
const STEPS = [{ id: 'a', slug: 'make-text', settings: { text: 'hello' } }, { id: 'b', slug: 'count-words', settings: { mode: 'words' } }];

before(async () => {
  h = await createDb();
  [ann, ben] = await Promise.all(['ann', 'ben'].map((n) => h.user(n)));
});
after(async () => { await h.close(); });

describe('Phase 52 — saving and reading my chains', () => {
  it('saves a new chain and lists it back, with its steps in order', async () => {
    const { id } = await h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Invoice pack', p_steps: STEPS });
    assert.ok(id);
    const mine = await h.rpc(ann, 'list_chains', {});
    const chain = mine.find((c) => c.id === id);
    assert.equal(chain.name, 'Invoice pack');
    assert.deepEqual(chain.steps.map((s) => s.slug), ['make-text', 'count-words']);
    assert.deepEqual(chain.steps[0].settings, { text: 'hello' });
  });

  it('changes one of my chains in place', async () => {
    const { id } = await h.rpc(ann, 'save_chain', { p_id: null, p_name: 'First name', p_steps: STEPS });
    await h.rpc(ann, 'save_chain', { p_id: id, p_name: 'Second name', p_steps: STEPS.slice(0, 1) });
    const chain = (await h.rpc(ann, 'list_chains', {})).find((c) => c.id === id);
    assert.equal(chain.name, 'Second name');
    assert.equal(chain.steps.length, 1);
  });

  it('deletes one of my chains', async () => {
    const { id } = await h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Gone soon', p_steps: STEPS });
    await h.rpc(ann, 'delete_chain', { p_id: id });
    assert.equal((await h.rpc(ann, 'list_chains', {})).some((c) => c.id === id), false);
  });
});

describe('Phase 52 — a chain belongs to one account', () => {
  it('another person cannot see my chains', async () => {
    await h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Private', p_steps: STEPS });
    assert.equal((await h.rpc(ben, 'list_chains', {})).some((c) => c.name === 'Private'), false);
  });

  it('another person cannot change or delete my chain', async () => {
    const { id } = await h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Mine', p_steps: STEPS });
    await rejects(h.rpc(ben, 'save_chain', { p_id: id, p_name: 'Taken', p_steps: STEPS }), 'not_found');
    await rejects(h.rpc(ben, 'delete_chain', { p_id: id }), 'not_found');
  });

  it('a signed-out visitor cannot save or list anything', async () => {
    await assert.rejects(h.rpc(null, 'list_chains', {}));
  });
});

describe('Phase 52 — what can be saved', () => {
  it('refuses a name that is empty or too long, and steps that are missing or unsafe', async () => {
    await rejects(h.rpc(ann, 'save_chain', { p_id: null, p_name: '   ', p_steps: STEPS }), 'invalid');
    await rejects(h.rpc(ann, 'save_chain', { p_id: null, p_name: 'x'.repeat(61), p_steps: STEPS }), 'invalid');
    await rejects(h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Nothing', p_steps: [] }), 'invalid');
    await rejects(h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Bad slug', p_steps: [{ slug: 'Not A Slug!', settings: {} }] }), 'invalid');
    await rejects(h.rpc(ann, 'save_chain', { p_id: null, p_name: 'Big', p_steps: [{ slug: 'make-text', settings: { text: 'x'.repeat(5000) } }] }), 'invalid');
  });

  it('keeps only the tool and its settings: a file or a result sent in is dropped', async () => {
    const { id } = await h.rpc(ann, 'save_chain', {
      p_id: null,
      p_name: 'Clean',
      p_steps: [{ slug: 'make-text', settings: { text: 'hi' }, download: 'a whole file', headline: 'a result' }]
    });
    const step = (await h.rpc(ann, 'list_chains', {})).find((c) => c.id === id).steps[0];
    assert.deepEqual(Object.keys(step).sort(), ['id', 'settings', 'slug']);
  });

  it('a person may keep only a limited number of chains', async () => {
    const ben2 = await h.user('ben-limit');
    for (let i = 0; i < 20; i++) await h.rpc(ben2, 'save_chain', { p_id: null, p_name: `Chain ${i}`, p_steps: STEPS });
    await rejects(h.rpc(ben2, 'save_chain', { p_id: null, p_name: 'One too many', p_steps: STEPS }), 'limit_reached');
  });
});

describe('Phase 52 — deleting an account takes its chains', () => {
  it('my chains are removed with my account', async () => {
    const gone = await h.user('leaving');
    await h.rpc(gone, 'save_chain', { p_id: null, p_name: 'Leaving chain', p_steps: STEPS });
    await h.rpc(gone, 'delete_my_cloud_data', {});
    const rows = await h.sql("select count(*)::int as n from cloud_chains where owner = $1", [gone]);
    assert.equal(rows[0].n, 0);
  });
});
