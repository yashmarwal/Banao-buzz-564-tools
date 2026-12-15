/**
 * Phase 35: the star-review table and the "only keep four things" rule.
 *  - One small table: five rows (1 to 5 stars), each holding how many people gave that many stars. No names, no text.
 *  - One rating per account, changeable: the counts always match the accounts, whatever order things happen in.
 *  - Permanent data in the database is only: the profile, landing pages, and these counts. Everything else is
 *    temporary and registered for automatic deletion.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

const counts = async () => Object.fromEntries((await h.sql('select stars, total::int as total from reviews order by stars')).map((r) => [r.stars, r.total]));
const sumOfCounts = async () => (await h.sql('select coalesce(sum(total),0)::int as n from reviews'))[0].n;
const ratedAccounts = async () => (await h.sql('select count(*)::int as n from profiles where review_stars is not null'))[0].n;
const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);

describe('Phase 35 — the reviews table', () => {
  it('is one small table of five rows, 1 to 5 stars, each starting at zero, with nothing else in it', async () => {
    const cols = (await h.sql("select column_name from information_schema.columns where table_schema='public' and table_name='reviews' order by ordinal_position")).map((r) => r.column_name);
    assert.deepEqual(cols, ['stars', 'total']);
    assert.deepEqual(await counts(), { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  });

  it('cannot hold a sixth row, a zero-star row or a negative count', async () => {
    await assert.rejects(h.sql('insert into reviews (stars, total) values (6, 0)'));
    await assert.rejects(h.sql('insert into reviews (stars, total) values (0, 0)'));
    await assert.rejects(h.sql('update reviews set total = -1 where stars = 3'));
  });

  it('is closed to direct access for signed-in people and for visitors', async () => {
    const u = await h.user('direct');
    for (const who of [u, null]) {
      await assert.rejects(h.sqlAs(who, 'select * from reviews'), /permission denied/);
      await assert.rejects(h.sqlAs(who, 'update reviews set total = 99 where stars = 5'), /permission denied/);
      await assert.rejects(h.sqlAs(who, 'insert into reviews (stars, total) values (5, 1) on conflict (stars) do update set total = 999'), /permission denied/);
      await assert.rejects(h.sqlAs(who, 'delete from reviews'), /permission denied/);
    }
    assert.equal(await sumOfCounts(), 0);
  });
});

describe('Phase 35 — giving a rating', () => {
  it('seven people giving four stars makes the 4-star row say 7', async () => {
    for (let i = 0; i < 7; i++) assert.deepEqual(await h.rpc(await h.user(`four-${i}`), 'submit_review', { p_stars: 4 }), { ok: true, stars: 4 });
    assert.deepEqual(await counts(), { 1: 0, 2: 0, 3: 0, 4: 7, 5: 0 });
  });

  it('the same person rating again with the same stars changes nothing', async () => {
    const u = await h.user('four-0');
    await h.rpc(u, 'submit_review', { p_stars: 4 });
    await h.rpc(u, 'submit_review', { p_stars: 4 });
    assert.equal((await counts())[4], 7);
  });

  it('changing your mind moves your one vote: it never counts twice', async () => {
    const u = await h.user('four-1');
    await h.rpc(u, 'submit_review', { p_stars: 2 });
    assert.deepEqual(await counts(), { 1: 0, 2: 1, 3: 0, 4: 6, 5: 0 });
    await h.rpc(u, 'submit_review', { p_stars: 5 });
    assert.deepEqual(await counts(), { 1: 0, 2: 0, 3: 0, 4: 6, 5: 1 });
    assert.equal(await sumOfCounts(), await ratedAccounts());
  });

  it('refuses anything that is not a whole number from 1 to 5', async () => {
    const u = await h.user('picky');
    for (const bad of [0, 6, -1, 4.5, 1e9, null]) await code(h.rpc(u, 'submit_review', { p_stars: bad }), 'invalid', 'stars');
    await assert.rejects(h.rpc(u, 'submit_review', { p_stars: 'five' }));
    assert.equal(await sumOfCounts(), await ratedAccounts());
    assert.equal((await h.sql('select review_stars from profiles where id = $1', [u]))[0].review_stars, null);
  });

  it('needs a signed-in person', async () => {
    await assert.rejects(h.rpc(null, 'submit_review', { p_stars: 5 }), /permission denied|not_signed_in/);
  });

  it('keeps the rating in the person\'s own profile, and only the function can change it', async () => {
    const u = await h.user('own');
    await h.rpc(u, 'submit_review', { p_stars: 3 });
    assert.equal((await h.sql('select review_stars from profiles where id = $1', [u]))[0].review_stars, 3);
    // a person cannot rewrite their profile directly (that would let the counts drift)
    await assert.rejects(h.sqlAs(u, 'update profiles set review_stars = 1 where id = $1', [u]), /permission denied/);
    await assert.rejects(h.sqlAs(u, "update profiles set email = 'x@y.z' where id = $1", [u]), /permission denied/);
    await assert.rejects(h.sqlAs(u, 'delete from profiles where id = $1', [u]), /permission denied/);
    await assert.rejects(h.sqlAs(null, 'select * from profiles'), /permission denied|^$/);
    // and they can still read only their own
    const mine = await h.sqlAs(u, 'select id from profiles');
    assert.deepEqual(mine.map((r) => r.id), [u]);
  });

  it('deleting an account takes its star out of the count', async () => {
    const u = await h.user('leaver');
    await h.rpc(u, 'submit_review', { p_stars: 1 });
    const before = await counts();
    await h.sql('delete from auth.users where id = $1', [u]);
    assert.equal((await counts())[1], before[1] - 1);
    assert.equal(await sumOfCounts(), await ratedAccounts());
  });

  it('property: 400 random ratings, changes and deletions, and the table always equals the accounts', async () => {
    let seed = 7;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
    const ids = [];
    for (let i = 0; i < 30; i++) ids.push(await h.user(`rand-${i}`));
    const alive = new Set(ids);
    for (let step = 0; step < 400; step++) {
      const id = ids[rnd(ids.length)];
      if (!alive.has(id)) continue;
      if (rnd(25) === 0) { await h.sql('delete from auth.users where id = $1', [id]); alive.delete(id); }
      else await h.rpc(id, 'submit_review', { p_stars: 1 + rnd(5) });
    }
    assert.equal(await sumOfCounts(), await ratedAccounts());
    const perStar = await h.sql('select review_stars as s, count(*)::int as n from profiles where review_stars is not null group by 1');
    const c = await counts();
    for (let s = 1; s <= 5; s++) assert.equal(c[s], perStar.find((r) => r.s === s)?.n ?? 0, `${s} stars`);
  });

  it('many people rating at the very same moment are all counted exactly once', async () => {
    const before = await sumOfCounts();
    const people = [];
    for (let i = 0; i < 40; i++) people.push(await h.user(`burst-${i}`));
    await Promise.all(people.map((p, i) => h.rpc(p, 'submit_review', { p_stars: 1 + (i % 5) })));
    assert.equal(await sumOfCounts(), before + 40);
    assert.equal(await sumOfCounts(), await ratedAccounts());
  });
});

describe('Phase 35 — only four kinds of permanent data', () => {
  it('the old per-person usage record is gone: no table, no view, no function (only one total per tool is kept, see phase 40)', async () => {
    assert.deepEqual(await h.sql("select table_name from information_schema.tables where table_schema='public' and table_name in ('user_feature_usage','user_tool_usage')"), []);
    assert.deepEqual(await h.sql("select proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname='public' and proname = 'increment_tool_usage'"), []);
  });

  it('every table in the database is the profile, a landing page, the review counts, the tool totals, or temporary data that is deleted automatically', async () => {
    // cloud_chains: a person's saved Studio chains, shown on the privacy page and deleted with the account
    const PERMANENT = new Set(['profiles', 'reviews', 'cloud_landings', 'tool_usage', 'cloud_chains']);
    const tables = (await h.sql("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'")).map((r) => r.table_name);
    const expiring = new Set((await h.sql('select tbl::text as t from cloud.expiring')).map((r) => r.t.replace(/^public\./, '')));
    // a child table is deleted along with its parent (foreign key with ON DELETE CASCADE)
    const cascades = await h.sql(`
      select c.conrelid::regclass::text as child, c.confrelid::regclass::text as parent
      from pg_constraint c where c.contype = 'f' and c.confdeltype = 'c' and c.connamespace = 'public'::regnamespace`);
    const temporary = new Set(expiring);
    // the public daily report: a week of reports, repeat history and run log lines, deleted by purge_discovery (not by cloud.expiring)
    for (const t of ['oss_reports', 'oss_repo_history', 'oss_run_log']) temporary.add(t);
    let grew = true;
    while (grew) {
      grew = false;
      for (const { child, parent } of cascades) {
        const p = parent.replace(/^public\./, ''); const ch = child.replace(/^public\./, '');
        if (temporary.has(p) && !temporary.has(ch)) { temporary.add(ch); grew = true; }
      }
    }
    const stray = tables.filter((t) => !PERMANENT.has(t) && !temporary.has(t));
    assert.deepEqual(stray, [], `these tables keep data forever: ${stray.join(', ')}`);
    for (const p of PERMANENT) assert.ok(tables.includes(p), `${p} should exist`);
  });
});
