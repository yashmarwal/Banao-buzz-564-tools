/**
 * Phase 26: the Landing Page as database rules on a real Postgres: one page per account, a slug nobody else has,
 * a small checked image, contact details, hide and delete, and a public read that only ever shows live pages.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, alice, bob, carol;
const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);
// a real, tiny PNG (1x1) as a data URL
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const page = (over = {}) => ({ slug: 'bakery', name: 'Asha\'s Bakery', tagline: 'Fresh every morning', description: 'Breads and cakes.\nOrder a day ahead.', email: 'hello@asha.example', whatsapp: '919876543210', ...over });
const save = (user, over) => h.rpc(user, 'save_landing', { p: page(over) });

before(async () => { h = await createDb(); alice = await h.user('alice'); bob = await h.user('bob'); carol = await h.user('carol'); });
after(async () => { await h.close(); });
const clear = async (...users) => { for (const u of users) await h.sql('delete from cloud_landings where owner = $1', [u]); };

describe('Phase 26 — landing page: making and editing', () => {
  it('makes a live page and gives it back to its owner', async () => {
    await clear(alice);
    const made = await save(alice);
    assert.equal(made.slug, 'bakery');
    assert.equal(made.status, 'live');
    assert.equal(made.name, "Asha's Bakery");
    assert.deepEqual(await h.rpc(alice, 'my_landing'), made);
  });

  it('is one page per account: saving again changes it, it never makes a second', async () => {
    await clear(alice);
    await save(alice);
    const changed = await save(alice, { name: 'New name', slug: 'bakery' });
    assert.equal(changed.name, 'New name');
    assert.equal((await h.sql('select count(*)::int as n from cloud_landings where owner = $1', [alice]))[0].n, 1);
  });

  it('lets the owner change the address, and frees the old one for someone else', async () => {
    await clear(alice, bob);
    await save(alice, { slug: 'old-name' });
    await save(alice, { slug: 'new-name' });
    assert.equal((await h.rpc(alice, 'my_landing')).slug, 'new-name');
    await save(bob, { slug: 'old-name' });
    assert.equal((await h.rpc(bob, 'my_landing')).slug, 'old-name');
  });

  it('keeps a slug unique: another account cannot take it, whatever the capital letters', async () => {
    await clear(alice, bob);
    await save(alice, { slug: 'taken' });
    await code(save(bob, { slug: 'taken' }), 'slug_taken');
    await code(save(bob, { slug: 'TAKEN' }), 'slug_taken');
  });

  it('refuses slugs that are too short, too long, or have bad characters or edges', async () => {
    await clear(bob);
    for (const slug of ['ab', 'a'.repeat(31), 'has space', 'under_score', '-leading', 'trailing-', 'dot.dot', 'slash/x', 'ünïcode', '']) {
      await code(save(bob, { slug }), 'invalid', 'slug');
    }
    for (const slug of ['abc', 'a'.repeat(30), 'a-b', 'shop-24', '24-shop']) {
      await clear(bob);
      assert.equal((await save(bob, { slug })).slug, slug);
    }
  });

  it('keeps names that the site itself uses for itself', async () => {
    await clear(bob);
    for (const slug of ['www', 'app', 'api', 'admin', 'studio', 'tool', 'tools', 'share', 'legal', 'offline', 'banao', 'support', 'login']) {
      await code(save(bob, { slug }), 'slug_reserved');
    }
  });

  it('checks the words: a name is needed, and nothing is longer than it should be', async () => {
    await clear(bob);
    await code(save(bob, { name: '   ' }), 'invalid', 'name');
    await code(save(bob, { name: 'n'.repeat(61) }), 'invalid', 'name');
    await code(save(bob, { tagline: 't'.repeat(101) }), 'invalid', 'tagline');
    await code(save(bob, { description: 'd'.repeat(601) }), 'invalid', 'description');
    const ok = await save(bob, { name: 'n'.repeat(60), tagline: 't'.repeat(100), description: 'd'.repeat(600) });
    assert.equal(ok.description.length, 600);
    await clear(bob);
    const bare = await save(bob, { tagline: '', description: '' }); // tagline and description are optional
    assert.equal(bare.tagline, '');
  });

  it('needs a way to be contacted: an email or a WhatsApp number, and checks both', async () => {
    await clear(bob);
    await code(save(bob, { email: '', whatsapp: '' }), 'invalid', 'contact');
    await code(save(bob, { email: null, whatsapp: null }), 'invalid', 'contact');
    for (const email of ['nope', 'a@b', '@b.co', 'a b@c.co', 'a@b..', `${'x'.repeat(250)}@b.co`]) await code(save(bob, { email, whatsapp: '' }), 'invalid', 'email');
    for (const whatsapp of ['12345', '0123456789', 'abcdefghij', '1'.repeat(16)]) await code(save(bob, { email: '', whatsapp }), 'invalid', 'whatsapp');
    assert.equal((await save(bob, { email: 'only@email.example', whatsapp: '' })).whatsapp, null);
    assert.equal((await save(bob, { email: '', whatsapp: '919876543210' })).email, null);
  });

  it('accepts a WhatsApp number typed with spaces, dashes, brackets or a plus, and keeps only the digits', async () => {
    await clear(bob);
    const saved = await save(bob, { email: '', whatsapp: '+91 (98765) 432-10' });
    assert.equal(saved.whatsapp, '919876543210');
  });

  it('needs a signed-in person', async () => {
    await assert.rejects(h.rpc(null, 'save_landing', { p: page() }), /permission denied/);
    await assert.rejects(h.rpc(null, 'my_landing'), /permission denied/);
  });
});

describe('Phase 26 — landing page: the picture', () => {
  it('takes a small real image, keeps it when the page is saved again without one, and removes it when asked', async () => {
    await clear(alice, bob, carol);
    const withImage = await save(alice, { image: PNG });
    assert.equal(withImage.image, PNG);
    const untouched = await h.rpc(alice, 'save_landing', { p: { ...page(), name: 'Renamed' } }); // no image key at all
    assert.equal(untouched.image, PNG);
    const removed = await h.rpc(alice, 'save_landing', { p: { ...page(), image: null } });
    assert.equal(removed.image, null);
  });

  it('refuses anything that is not a png, jpeg or webp picture, or is too big', async () => {
    await clear(alice, bob, carol);
    for (const image of [
      'http://evil.example/x.png', 'javascript:alert(1)', 'data:text/html;base64,PGgxPmhpPC9oMT4=', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      'data:image/gif;base64,R0lGODlhAQABAAAAACw=', 'data:image/png;base64,not base64!', 'data:image/png;base64,', 'data:image/png,rawbytes', 5,
      'data:image/png;base64,' + 'A'.repeat(200001)
    ]) {
      await code(h.rpc(alice, 'save_landing', { p: { ...page(), image } }), 'invalid', 'image');
    }
    for (const type of ['png', 'jpeg', 'webp']) {
      assert.ok((await h.rpc(alice, 'save_landing', { p: { ...page(), image: PNG.replace('image/png', `image/${type}`) } })).image.startsWith(`data:image/${type}`));
    }
    const nearLimit = 'data:image/webp;base64,' + 'A'.repeat(200000 - 'data:image/webp;base64,'.length);
    assert.equal((await h.rpc(alice, 'save_landing', { p: { ...page(), image: nearLimit } })).image.length, 200000);
  });
});

describe('Phase 26 — landing page: the public page', () => {
  it('anyone, signed in or not, can read a live page, and gets exactly the fields to show', async () => {
    await clear(alice);
    await save(alice, { slug: 'public-shop', image: PNG });
    const asVisitor = await h.rpc(null, 'get_landing', { p_slug: 'public-shop' });
    assert.deepEqual(Object.keys(asVisitor).sort(), ['description', 'email', 'image', 'name', 'slug', 'tagline', 'whatsapp']);
    assert.equal(asVisitor.name, "Asha's Bakery");
    assert.equal((await h.rpc(bob, 'get_landing', { p_slug: 'PUBLIC-SHOP' })).slug, 'public-shop'); // capitals do not matter
    assert.ok(!JSON.stringify(asVisitor).includes(alice), 'the owner\'s account id must not be public');
  });

  it('does not show a hidden page, a deleted page, or one that never existed', async () => {
    await clear(alice);
    await save(alice, { slug: 'now-you-see' });
    await h.rpc(alice, 'set_landing_live', { p_live: false });
    await code(h.rpc(null, 'get_landing', { p_slug: 'now-you-see' }), 'not_found');
    assert.equal((await h.rpc(alice, 'my_landing')).status, 'hidden'); // the owner still has it
    await h.rpc(alice, 'set_landing_live', { p_live: true });
    assert.equal((await h.rpc(null, 'get_landing', { p_slug: 'now-you-see' })).slug, 'now-you-see');
    await h.rpc(alice, 'delete_landing');
    await code(h.rpc(null, 'get_landing', { p_slug: 'now-you-see' }), 'not_found');
    await code(h.rpc(null, 'get_landing', { p_slug: 'never-existed' }), 'not_found');
    await code(h.rpc(null, 'get_landing', { p_slug: "'; drop table x; --" }), 'not_found');
  });

  it('saving a hidden page does not quietly make it public again', async () => {
    await clear(alice);
    await save(alice, { slug: 'stays-hidden' });
    await h.rpc(alice, 'set_landing_live', { p_live: false });
    await save(alice, { slug: 'stays-hidden', name: 'Edited while hidden' });
    assert.equal((await h.rpc(alice, 'my_landing')).status, 'hidden');
    await code(h.rpc(null, 'get_landing', { p_slug: 'stays-hidden' }), 'not_found');
  });

  it('tells a signed-in person whether an address is free before they commit to it', async () => {
    await clear(alice, bob);
    await save(alice, { slug: 'checked-name' });
    assert.deepEqual(await h.rpc(bob, 'landing_slug_free', { p_slug: 'checked-name' }), { free: false, reason: 'taken' });
    assert.deepEqual(await h.rpc(bob, 'landing_slug_free', { p_slug: 'free-name' }), { free: true, reason: null });
    assert.deepEqual(await h.rpc(bob, 'landing_slug_free', { p_slug: 'www' }), { free: false, reason: 'reserved' });
    assert.deepEqual(await h.rpc(bob, 'landing_slug_free', { p_slug: 'x' }), { free: false, reason: 'invalid' });
    assert.deepEqual(await h.rpc(alice, 'landing_slug_free', { p_slug: 'checked-name' }), { free: true, reason: null }); // your own
  });
});

describe('Phase 26 — landing page: owning it', () => {
  it('shows each person only their own page', async () => {
    await clear(alice, bob);
    await save(alice, { slug: 'alices-page' });
    assert.equal(await h.rpc(bob, 'my_landing'), null);
    await code(h.rpc(bob, 'set_landing_live', { p_live: false }), 'not_found');
    await code(h.rpc(bob, 'delete_landing'), 'not_found');
    assert.equal((await h.rpc(alice, 'my_landing')).slug, 'alices-page');
  });

  it('does not expire: a page stays until its owner removes it', async () => {
    const expiring = await h.sql("select count(*)::int as n from cloud.expiring where tbl = 'public.cloud_landings'::regclass");
    assert.equal(expiring[0].n, 0);
    await clear(alice);
    await save(alice, { slug: 'forever' });
    await h.sql('select cloud.purge_expired()');
    assert.equal((await h.rpc(null, 'get_landing', { p_slug: 'forever' })).slug, 'forever');
  });

  it('is removed with "delete everything I made" and when the account is deleted', async () => {
    await clear(carol);
    await save(carol, { slug: 'carols-page' });
    await h.rpc(carol, 'delete_my_cloud_data');
    await code(h.rpc(null, 'get_landing', { p_slug: 'carols-page' }), 'not_found');
    const dave = await h.user('dave');
    await save(dave, { slug: 'daves-page', image: PNG });
    await h.sql('delete from auth.users where id = $1', [dave]);
    assert.equal((await h.sql("select count(*)::int as n from cloud_landings where slug = 'daves-page'"))[0].n, 0);
  });

  it('the table cannot be opened directly', async () => {
    await assert.rejects(h.sqlAs(alice, 'select * from cloud_landings'), /permission denied/);
    await assert.rejects(h.sqlAs(null, 'select * from cloud_landings'), /permission denied/);
    await assert.rejects(h.sqlAs(alice, "update cloud_landings set name = 'x'"), /permission denied/);
  });
});

describe('Phase 26 — one address, one owner; and nobody can pass as us', () => {
  it('two people can never have the same address: the second is told it is taken, even with different capitals or spaces', async () => {
    await clear(alice, bob);
    await save(alice, { slug: 'asha-bakery' });
    await code(save(bob, { slug: 'asha-bakery' }), 'slug_taken');
    await code(save(bob, { slug: '  ASHA-Bakery ' }), 'slug_taken');
    assert.deepEqual(await h.rpc(bob, 'landing_slug_free', { p_slug: 'Asha-Bakery' }), { free: false, reason: 'taken' });
    assert.equal((await h.sql("select count(*)::int as n from cloud_landings where slug = 'asha-bakery'"))[0].n, 1);
  });

  it('two people CAN have the same business name, because only the address has to be different', async () => {
    await clear(alice, bob);
    await save(alice, { slug: 'asha-one', name: 'Asha Bakery' });
    assert.equal((await save(bob, { slug: 'asha-two', name: 'Asha Bakery' })).name, 'Asha Bakery');
  });

  it('a name frees up again when its owner changes it, deletes the page, or deletes the account', async () => {
    await clear(alice, bob, carol);
    await save(alice, { slug: 'free-me' });
    await save(alice, { slug: 'moved-on' });
    assert.equal((await save(bob, { slug: 'free-me' })).slug, 'free-me');
    await h.rpc(bob, 'delete_landing');
    assert.equal((await save(carol, { slug: 'free-me' })).slug, 'free-me');
    const gone = await h.user('goner-landing');
    await save(gone, { slug: 'goner-page' });
    await h.sql('delete from auth.users where id = $1', [gone]);
    await clear(alice);
    assert.equal((await save(alice, { slug: 'goner-page' })).slug, 'goner-page');
  });

  it('our own names cannot be taken, in any spelling, or inside a longer name: banao, banao-buzz, phaseline', async () => {
    await clear(bob);
    for (const slug of ['banao-buzz', 'banaobuzz', 'phaseline', 'banao-sweets', 'my-banao', 'banaobuzz-support', 'phaseline-labs', 'official-phaseline', 'buzz', 'banao']) {
      await code(save(bob, { slug }), 'slug_reserved', undefined);
      assert.deepEqual(await h.rpc(bob, 'landing_slug_free', { p_slug: slug }), { free: false, reason: 'reserved' }, slug);
    }
    for (const slug of ['banana-shop', 'buzzfeed-fan', 'bano-store', 'phase-line', 'pha-seline']) {
      await clear(bob);
      assert.equal((await save(bob, { slug })).slug, slug, `${slug} should be allowed`);
    }
  });
});
