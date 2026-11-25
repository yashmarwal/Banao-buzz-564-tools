/**
 * Phase 21: the shared base under every cloud feature (forms, polls, landing page, trips, games), tested on a real
 * Postgres: private helpers, short error codes, tidy-up of expired data, "delete everything I made".
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

describe('Phase 21 — cloud base', () => {
  it('every migration applies cleanly, in order, on an empty database', async () => {
    const tables = await h.sql("select count(*)::int as n from information_schema.tables where table_schema = 'cloud'");
    assert.ok(tables[0].n >= 3, 'the cloud schema has its tables');
  });

  it('the cloud schema is private: signed-in and anonymous visitors cannot read it', async () => {
    const u = await h.user('reader');
    await assert.rejects(h.sqlAs(u, 'select * from cloud.limits'), /permission denied/);
    await assert.rejects(h.sqlAs(null, 'select * from cloud.limits'), /permission denied/);
  });

  it('new_id makes short, unambiguous, unique codes', async () => {
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const [{ id }] = await h.sql('select cloud.new_id(8) as id');
      assert.match(id, /^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/);
      seen.add(id);
    }
    assert.equal(seen.size, 300);
    const [{ id }] = await h.sql('select cloud.new_id(12) as id');
    assert.equal(id.length, 12);
  });

  it('limit_of reads the limits that features register, and complains about one that is missing', async () => {
    await h.sql("insert into cloud.limits (name, value) values ('t_limit', 7) on conflict (name) do update set value = 7");
    const [{ v }] = await h.sql("select cloud.limit_of('t_limit') as v");
    assert.equal(v, 7);
    await assert.rejects(h.sql("select cloud.limit_of('nope')"), /unknown_limit/);
  });

  it('errors are short codes, so the screen can show a friendly sentence', async () => {
    await h.sql(`create or replace function public.t_fail() returns jsonb language plpgsql security definer set search_path = public as $$
      begin perform cloud.fail('limit_reached', 'forms'); return '{}'::jsonb; end $$`);
    await h.sql("select cloud.expose('public.t_fail()'::regprocedure)");
    const u = await h.user('failer');
    await assert.rejects(h.rpc(u, 't_fail'), (e) => e.message === 'limit_reached' && e.detail === 'forms');
  });

  it('expose() makes a function callable by signed-in users only (or by anyone, when asked)', async () => {
    await h.sql(`create or replace function public.t_who() returns jsonb language plpgsql security definer set search_path = public as $$
      begin return to_jsonb(coalesce(auth.uid()::text, 'nobody')); end $$`);
    await h.sql("select cloud.expose('public.t_who()'::regprocedure)");
    const u = await h.user('exposed');
    assert.equal(await h.rpc(u, 't_who'), u);
    await assert.rejects(h.rpc(null, 't_who'), /permission denied/);
    await h.sql("select cloud.expose('public.t_who()'::regprocedure, true)");
    assert.equal(await h.rpc(null, 't_who'), 'nobody');
  });

  it('signed-out people cannot ask to delete their data', async () => {
    await assert.rejects(h.rpc(null, 'delete_my_cloud_data'), /permission denied/);
  });

  describe('tidying up', () => {
    before(async () => {
      await h.db.exec(`create table public.t_things (id serial primary key, owner uuid not null references auth.users(id) on delete cascade, expires_at timestamptz not null);
        alter table public.t_things enable row level security;
        insert into cloud.expiring (tbl) values ('public.t_things'::regclass);
        insert into cloud.owned (tbl, owner_col) values ('public.t_things'::regclass, 'owner');`);
    });

    it('purge_expired deletes only what has expired, and says how many', async () => {
      const u = await h.user('keeper');
      await h.sql("insert into public.t_things (owner, expires_at) values ($1, now() - interval '1 minute'), ($1, now() - interval '2 days'), ($1, now() + interval '1 day')", [u]);
      const [{ n }] = await h.sql('select cloud.purge_expired() as n');
      assert.ok(n >= 2);
      const left = await h.sql('select count(*)::int as n from public.t_things where owner = $1', [u]);
      assert.equal(left[0].n, 1, 'the one that has not expired is still there');
    });

    it('delete_my_cloud_data removes everything the person made and nobody else\'s', async () => {
      const a = await h.user('leaver'), b = await h.user('stayer');
      await h.sql("insert into public.t_things (owner, expires_at) values ($1, now() + interval '1 day'), ($1, now() + interval '1 day'), ($2, now() + interval '1 day')", [a, b]);
      const result = await h.rpc(a, 'delete_my_cloud_data');
      assert.ok(result.deleted >= 2);
      assert.equal((await h.sql('select count(*)::int as n from public.t_things where owner = $1', [a]))[0].n, 0);
      assert.equal((await h.sql('select count(*)::int as n from public.t_things where owner = $1', [b]))[0].n, 1);
    });

    it('deleting the account removes the data too (cascade)', async () => {
      const gone = await h.user('goner');
      await h.sql("insert into public.t_things (owner, expires_at) values ($1, now() + interval '1 day')", [gone]);
      await h.sql('delete from auth.users where id = $1', [gone]);
      assert.equal((await h.sql('select count(*)::int as n from public.t_things where owner = $1', [gone]))[0].n, 0);
    });
  });

  it('the daily cleanup is scheduled when pg_cron is on, and says so plainly when it is not', async () => {
    const [{ msg }] = await h.sql('select cloud.schedule_purge() as msg');
    assert.match(msg, /pg_cron is not enabled|scheduled/);
  });
});
