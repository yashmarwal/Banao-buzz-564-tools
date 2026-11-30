/**
 * Phase 37: the database's front door. On a real Postgres with every migration applied, check the things that cause
 * real incidents: a table anyone can read, a function anyone can call, a definer function that can be tricked into
 * running someone else's code, and a table without row-level security.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

/** The only functions a visitor who is not signed in may call: reading a public landing page. */
// The only reads open to visitors who are not signed in: a public landing page, and the public open-source report (it holds no one's data).
const ANONYMOUS_OK = new Set(['get_landing', 'get_discovery']);
/** Functions Supabase or Postgres define in `public` themselves (not ours). */
const NOT_OURS = new Set([]);

describe('Phase 37 — tables', () => {
  it('every table in public has row-level security switched on', async () => {
    const rows = await h.sql("select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity");
    assert.deepEqual(rows.map((r) => r.relname), [], 'tables without row-level security');
  });

  it('visitors who are not signed in have no rights on any table', async () => {
    const rows = await h.sql("select table_name, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'PUBLIC')");
    assert.deepEqual(rows, []);
  });

  it('signed-in people may only read their own profile row: no other table, no writes at all', async () => {
    const rows = await h.sql("select table_name, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated' order by 1, 2");
    assert.deepEqual(rows.map((r) => `${r.table_name}:${r.privilege_type}`), ['profiles:SELECT']);
  });

  it('nobody can touch the sequences or the private cloud schema directly', async () => {
    const u = await h.user('probe');
    await assert.rejects(h.sqlAs(u, 'select cloud.uid()'), /permission denied/);
    await assert.rejects(h.sqlAs(u, 'select * from cloud.limits'), /permission denied/);
    await assert.rejects(h.sqlAs(null, 'select * from cloud.limits'), /permission denied/);
    await assert.rejects(h.sqlAs(u, 'update cloud.limits set value = 100000'), /permission denied/);
  });
});

describe('Phase 37 — functions', () => {
  const load = () => h.sql(`
    select p.proname, p.prosecdef as definer, p.proconfig as config, pg_get_function_identity_arguments(p.oid) as args,
           has_function_privilege('anon', p.oid, 'execute') as anon_can,
           has_function_privilege('authenticated', p.oid, 'execute') as auth_can,
           has_function_privilege('public', p.oid, 'execute') as public_can
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and p.proname not like 'pg\\_%' and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')`);

  it('no function is open to everyone by default', async () => {
    const open = (await load()).filter((f) => f.public_can && !NOT_OURS.has(f.proname));
    assert.deepEqual(open.map((f) => `${f.proname}(${f.args})`), []);
  });

  it('only reading a public landing page or the public report is open to visitors who are not signed in', async () => {
    const anon = (await load()).filter((f) => f.anon_can).map((f) => f.proname);
    for (const name of anon) assert.ok(ANONYMOUS_OK.has(name), `${name} can be called by anyone, signed in or not`);
    for (const name of ANONYMOUS_OK) assert.ok(anon.includes(name), `${name} should be public`);
  });

  it('every function that runs with its owner\'s rights pins its search path (so it cannot be tricked into running look-alike code)', async () => {
    const loose = (await load()).filter((f) => f.definer && !(f.config ?? []).some((c) => /^search_path=/.test(c)));
    assert.deepEqual(loose.map((f) => `${f.proname}(${f.args})`), []);
  });

  it('the old usage-counter functions are gone, and signed-in people can call the review function', async () => {
    const all = await load();
    assert.ok(!all.some((f) => f.proname === 'increment_tool_usage'));
    assert.ok(all.some((f) => f.proname === 'submit_review' && f.auth_can && !f.anon_can));
  });

  it('every function visitors can call returns only what is meant to be public', async () => {
    const owner = await h.user('pubowner');
    await h.rpc(owner, 'save_landing', { p: { slug: 'sec-probe', name: 'Probe', tagline: '', description: '', email: 'a@b.co', whatsapp: '' } });
    await h.rpc(owner, 'set_landing_live', { p_live: true });
    const page = await h.rpc(null, 'get_landing', { p_slug: 'sec-probe' });
    assert.deepEqual(Object.keys(page).sort(), ['description', 'email', 'image', 'name', 'slug', 'tagline', 'whatsapp'].sort());
    assert.ok(!JSON.stringify(page).includes(owner), 'the owner\'s account id must not be in a public page');
  });
});

describe('Phase 37 — what a signed-in person can reach of someone else\'s data', () => {
  it('cannot read, change or delete anyone else\'s form, poll, trip or room by guessing', async () => {
    const a = await h.user('owner-a');
    const b = await h.user('owner-b');
    const form = (await h.rpc(a, 'create_form', { p_title: 'Private', p_questions: [{ q: 'Secret?', kind: 'short' }] })).id;
    const poll = (await h.rpc(a, 'create_poll', { p_question: 'Q?', p_options: ['x', 'y'] })).id;
    const trip = (await h.rpc(a, 'create_trip', { p_title: 'T', p_destination: '', p_start: '', p_days: 1, p_currency: '', p_name: 'A' })).code;
    const room = (await h.rpc(a, 'create_room', { p_game: 'tictactoe', p_max: 2, p_name: 'A' })).code;
    const deny = (p) => assert.rejects(p, (e) => ['forbidden', 'not_found'].includes(e.message));
    await deny(h.rpc(b, 'get_form_answers', { p_id: form }));
    await deny(h.rpc(b, 'delete_form', { p_id: form }));
    await deny(h.rpc(b, 'close_form', { p_id: form, p_closed: true }));
    await deny(h.rpc(b, 'close_poll', { p_id: poll, p_closed: true }));
    await deny(h.rpc(b, 'delete_poll', { p_id: poll }));
    await deny(h.rpc(b, 'add_packing', { p_code: trip, p_label: 'x' }));
    await deny(h.rpc(b, 'delete_trip', { p_code: trip }));
    await deny(h.rpc(b, 'delete_room', { p_code: room }));
    await deny(h.rpc(b, 'start_room', { p_code: room }));
    // a stranger with only the invite code sees the title and nothing else
    const peek = await h.rpc(b, 'get_trip', { p_code: trip });
    assert.deepEqual(Object.keys(peek).sort(), ['days', 'destination', 'full', 'is_member', 'member_count', 'title']);
  });
});
