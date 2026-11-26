/**
 * Phase 40: the database, finished. Things that only go wrong on a real project: sign-up that must never fail, a
 * profile that must always exist, clean-up that works even if the hourly job was never switched on, and a self-check
 * file (supabase/verify.sql) the owner can paste into the SQL editor to see everything is closed and in place.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb, migrationsDir } from './lib/pg-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);
const migration = () => fs.readFileSync(path.join(migrationsDir, fs.readdirSync(migrationsDir).filter((f) => /database_final/.test(f))[0]), 'utf8');

describe('Phase 40 — sign-up and profiles', () => {
  it('the profile table gives signed-in people only the right to read their own row, nothing else', async () => {
    const rows = await h.sql("select privilege_type from information_schema.role_table_grants where table_schema = 'public' and table_name = 'profiles' and grantee in ('authenticated', 'anon', 'PUBLIC')");
    assert.deepEqual(rows.map((r) => r.privilege_type), ['SELECT']);
  });

  it('two accounts with the same email (for example one with Google and one with a password) both sign up, and both get a profile', async () => {
    await h.sql("insert into auth.users (id, email) values (gen_random_uuid(), 'twin@example.test'), (gen_random_uuid(), 'twin@example.test')");
    const rows = await h.sql("select count(*)::int as n from profiles where email = 'twin@example.test'");
    assert.equal(rows[0].n, 2);
  });

  it('the display name comes from the full name, else the name, else the start of the email', async () => {
    await h.sql(`insert into auth.users (id, email, raw_user_meta_data) values
      ('00000000-0000-0000-0000-0000000000f1', 'a@example.test', '{"full_name":"Asha Rao","name":"Other"}'),
      ('00000000-0000-0000-0000-0000000000f2', 'b@example.test', '{"name":"Ravi K"}'),
      ('00000000-0000-0000-0000-0000000000f3', 'carol@example.test', '{}'),
      ('00000000-0000-0000-0000-0000000000f4', null, '{}')`);
    const names = Object.fromEntries((await h.sql("select id, display_name from profiles where id::text like '00000000-0000-0000-0000-0000000000f%'")).map((r) => [r.id.slice(-1), r.display_name]));
    assert.deepEqual(names, { 1: 'Asha Rao', 2: 'Ravi K', 3: 'carol', 4: 'Friend' });
  });

  it('an account that somehow has no profile gets one the first time it needs it (a rating works)', async () => {
    const id = await h.user('orphan');
    await h.sql('delete from profiles where id = $1', [id]);
    assert.deepEqual(await h.rpc(id, 'submit_review', { p_stars: 3 }), { ok: true, stars: 3 });
    assert.equal((await h.sql('select review_stars from profiles where id = $1', [id]))[0].review_stars, 3);
  });

  it('running the setup again gives a profile to anyone who was missing one, and changes nobody else', async () => {
    await h.sql('alter table auth.users disable trigger on_auth_user_created');
    await h.sql("insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'early@example.test')");
    await h.sql('alter table auth.users enable trigger on_auth_user_created');
    assert.equal((await h.sql("select count(*)::int as n from profiles where id = '00000000-0000-0000-0000-0000000000e1'"))[0].n, 0);
    const before = (await h.sql('select count(*)::int as n from profiles'))[0].n;
    await h.db.exec(migration());
    assert.equal((await h.sql("select count(*)::int as n from profiles where id = '00000000-0000-0000-0000-0000000000e1'"))[0].n, 1);
    assert.equal((await h.sql('select count(*)::int as n from profiles'))[0].n, before + 1);
  });
});

describe('Phase 40 — nothing left open on the API roles', () => {
  it('no sequence can be used by visitors or signed-in people', async () => {
    const open = await h.sql(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'S' and (has_sequence_privilege('anon', c.oid, 'USAGE') or has_sequence_privilege('authenticated', c.oid, 'USAGE') or has_sequence_privilege('anon', c.oid, 'SELECT') or has_sequence_privilege('authenticated', c.oid, 'SELECT'))`);
    assert.deepEqual(open.map((r) => r.relname), []);
  });
});

describe('Phase 40 — clean-up that does not depend on the hourly job', () => {
  it('every table that expires has an index on its expiry time, so clean-up stays quick as data grows', async () => {
    const tables = (await h.sql('select tbl::text as t from cloud.expiring')).map((r) => r.t.replace(/^public\./, ''));
    assert.ok(tables.length >= 4);
    for (const t of tables) {
      const idx = await h.sql("select indexdef from pg_indexes where schemaname = 'public' and tablename = $1 and indexdef ~ '\\(expires_at\\)'", [t]);
      assert.ok(idx.length >= 1, `${t} has no index on expires_at`);
    }
  });

  it('creating something now and then deletes what has expired, even with no scheduled job', async () => {
    await h.sql("update cloud.limits set value = 100 where name = 'purge_chance_percent'");
    try {
      const owner = await h.user('purger');
      const other = await h.user('purger2');
      const old = (await h.rpc(owner, 'create_poll', { p_question: 'Old?', p_options: ['a', 'b'] })).id;
      await h.sql("update cloud_polls set expires_at = now() - interval '1 hour' where id = $1", [old]);
      assert.equal((await h.sql('select count(*)::int as n from cloud_polls where id = $1', [old]))[0].n, 1);
      await h.rpc(other, 'create_poll', { p_question: 'New?', p_options: ['a', 'b'] });
      assert.equal((await h.sql('select count(*)::int as n from cloud_polls where id = $1', [old]))[0].n, 0, 'the expired poll should have been removed');
    } finally { await h.sql("update cloud.limits set value = 2 where name = 'purge_chance_percent'"); }
  });

  it('with the chance set to zero, nothing is purged by creating things', async () => {
    await h.sql("update cloud.limits set value = 0 where name = 'purge_chance_percent'");
    try {
      const owner = await h.user('keeper');
      const other = await h.user('keeper2');
      const old = (await h.rpc(owner, 'create_poll', { p_question: 'Old?', p_options: ['a', 'b'] })).id;
      await h.sql("update cloud_polls set expires_at = now() - interval '1 hour' where id = $1", [old]);
      await h.rpc(other, 'create_poll', { p_question: 'New?', p_options: ['a', 'b'] });
      assert.equal((await h.sql('select count(*)::int as n from cloud_polls where id = $1', [old]))[0].n, 1);
    } finally { await h.sql("update cloud.limits set value = 2 where name = 'purge_chance_percent'"); }
  });

  it('a failure while cleaning up never stops someone creating their poll', async () => {
    await h.sql("update cloud.limits set value = 100 where name = 'purge_chance_percent'");
    await h.sql("create or replace function cloud.purge_expired() returns int language plpgsql as $$ begin raise exception 'boom'; end $$");
    try {
      const u = await h.user('unlucky');
      assert.match((await h.rpc(u, 'create_poll', { p_question: 'Still works?', p_options: ['a', 'b'] })).id, /^[a-z2-9]{8}$/);
    } finally {
      await h.sql("update cloud.limits set value = 2 where name = 'purge_chance_percent'");
      await h.db.exec(fs.readFileSync(path.join(migrationsDir, '20261125000000_cloud_base.sql'), 'utf8'));
    }
  });
});

describe('Phase 40 — most-used features: one total per tool, never linked to a person', () => {
  const total = async (tool) => (await h.sql('select total::int as t from tool_usage where tool = $1', [tool]))[0]?.t ?? 0;

  it('the table holds only a tool address, a total and the last time: no account, no input, nothing else', async () => {
    const cols = (await h.sql("select column_name from information_schema.columns where table_schema='public' and table_name='tool_usage' order by ordinal_position")).map((r) => r.column_name);
    assert.deepEqual(cols, ['tool', 'total', 'last_used']);
  });

  it("every use adds one to that tool's total, for everybody together", async () => {
    const a = await h.user('use-a');
    const b = await h.user('use-b');
    const before = await total('pdf-merger');
    assert.deepEqual(await h.rpc(a, 'record_tool_use', { p_tool: 'pdf-merger' }), { counted: true });
    assert.deepEqual(await h.rpc(b, 'record_tool_use', { p_tool: 'pdf-merger' }), { counted: true });
    await h.rpc(a, 'record_tool_use', { p_tool: ' PDF-Merger ' }); // spaces and capitals are tidied
    assert.equal(await total('pdf-merger'), before + 3);
    await h.rpc(a, 'record_tool_use', { p_tool: 'word-character-counter' });
    assert.equal(await total('word-character-counter'), 1);
  });

  it('nothing in the table can be traced to a person, and deleting an account leaves the totals as they were', async () => {
    const id = await h.user('use-gone');
    await h.rpc(id, 'record_tool_use', { p_tool: 'unit-gone-check' });
    const before = await total('unit-gone-check');
    await h.rpc(id, 'delete_my_account', { p_confirm: 'delete my account' });
    assert.equal(await total('unit-gone-check'), before);
    assert.ok(!JSON.stringify(await h.sql('select * from tool_usage')).includes(id));
  });

  it('refuses anything that is not a tool address, and needs a signed-in person', async () => {
    const u = await h.user('use-bad');
    for (const bad of ['', 'a', 'x'.repeat(81), 'has space', 'semi;colon', "quote'", '../etc', '-leading', null]) await code(h.rpc(u, 'record_tool_use', { p_tool: bad }), 'invalid', 'tool');
    await assert.rejects(h.rpc(null, 'record_tool_use', { p_tool: 'pdf-merger' }), /permission denied|not_signed_in/);
  });

  it('is closed to direct access, so nobody can edit the totals by hand', async () => {
    const u = await h.user('use-direct');
    for (const who of [u, null]) {
      await assert.rejects(h.sqlAs(who, 'select * from tool_usage'), /permission denied/);
      await assert.rejects(h.sqlAs(who, "update tool_usage set total = 999999 where tool = 'pdf-merger'"), /permission denied/);
      await assert.rejects(h.sqlAs(who, "insert into tool_usage (tool, total) values ('hack', 5)"), /permission denied/);
    }
  });

  it('one account cannot pump a number: past the daily limit, uses are quietly not counted', async () => {
    await h.sql("update cloud.limits set value = 5 where name = 'tool_uses_per_day'");
    try {
      const u = await h.user('use-pump');
      const before = await total('pump-target');
      const answers = [];
      for (let i = 0; i < 9; i++) answers.push((await h.rpc(u, 'record_tool_use', { p_tool: 'pump-target' })).counted);
      assert.deepEqual(answers, [true, true, true, true, true, false, false, false, false]);
      assert.equal(await total('pump-target'), before + 5);
      // tomorrow it counts again
      await h.sql("update profiles set uses_day = (now() at time zone 'utc')::date - 1 where id = $1", [u]);
      assert.equal((await h.rpc(u, 'record_tool_use', { p_tool: 'pump-target' })).counted, true);
    } finally { await h.sql("update cloud.limits set value = 300 where name = 'tool_uses_per_day'"); }
  });

  it('the table cannot be filled with made-up names: past the row limit, new names are not added but existing ones still count', async () => {
    await h.sql("update cloud.limits set value = 3 where name = 'tool_usage_rows'");
    await h.sql('delete from tool_usage');
    try {
      const u = await h.user('use-names');
      for (const n of ['name-one', 'name-two', 'name-three']) assert.equal((await h.rpc(u, 'record_tool_use', { p_tool: n })).counted, true);
      assert.equal((await h.rpc(u, 'record_tool_use', { p_tool: 'name-four' })).counted, false);
      assert.equal((await h.rpc(u, 'record_tool_use', { p_tool: 'name-one' })).counted, true);
      assert.deepEqual((await h.sql('select count(*)::int as n from tool_usage'))[0].n, 3);
      assert.equal(await total('name-one'), 2);
    } finally { await h.sql("update cloud.limits set value = 500 where name = 'tool_usage_rows'"); }
  });

  it('many people using a tool at the same moment are all counted', async () => {
    const people = [];
    for (let i = 0; i < 30; i++) people.push(await h.user(`burst-use-${i}`));
    const before = await total('burst-tool');
    await Promise.all(people.map((p) => h.rpc(p, 'record_tool_use', { p_tool: 'burst-tool' })));
    assert.equal(await total('burst-tool'), before + 30);
  });
});

describe('Phase 40 — the self-check the owner can run (supabase/verify.sql)', () => {
  it('reports every check as passing on a correctly set-up database, except the hourly job where the extension is off', async () => {
    const sql = fs.readFileSync(path.join(root, 'supabase', 'verify.sql'), 'utf8');
    const rows = await h.sql(sql);
    assert.ok(rows.length >= 11, `only ${rows.length} checks`);
    const failing = rows.filter((r) => !r.ok && !/hourly clean-up/i.test(r.label));
    assert.deepEqual(failing.map((r) => `${r.label}: ${r.detail}`), []);
    assert.ok(rows.some((r) => /hourly clean-up/i.test(r.label)), 'the clean-up job must be reported');
  });

  it('actually catches a problem: opening a table to visitors makes it fail', async () => {
    const sql = fs.readFileSync(path.join(root, 'supabase', 'verify.sql'), 'utf8');
    await h.sql('grant select on public.reviews to anon');
    try {
      const rows = await h.sql(sql);
      assert.ok(rows.some((r) => !r.ok && /visitors/i.test(r.label)), 'the open table must be reported');
    } finally { await h.sql('revoke all on public.reviews from anon'); }
  });
});
