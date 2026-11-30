/**
 * Phase 53 (database): the open-source report. Anyone can read the latest report (no account needed); only the server
 * can clean old reports away; and reports older than 90 days are removed by that clean-up.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, ann;
before(async () => {
  h = await createDb();
  ann = await h.user('ann');
});
after(async () => { await h.close(); });

describe('Phase 53 — reading the report', () => {
  it('before any run there is no report, and that is said plainly', async () => {
    const out = await h.rpc(null, 'get_discovery', {});
    assert.equal(out.report, null);
    assert.deepEqual(out.recent_runs, []);
  });

  it('anyone can read the latest report, with no account', async () => {
    await h.sql(
      `insert into oss_reports (window_from, window_to, candidates_checked, body)
       values (now() - interval '6 hours', now(), 12, $1::jsonb)`,
      [JSON.stringify({ summary: { candidates_checked: 12, recommended: 1, window_hours: 6 }, repositories: [{ name: 'alpha', url: 'https://github.com/acme/alpha' }], hidden_gems: [], opportunities: [], updates: [] })]
    );
    const out = await h.rpc(null, 'get_discovery', {});
    assert.equal(out.report.candidates_checked, 12);
    assert.equal(out.report.repositories[0].name, 'alpha');
    assert.equal(out.recent_runs.length, 1);
  });

  it('the latest of several reports is the one shown', async () => {
    await h.sql(
      `insert into oss_reports (run_at, window_from, window_to, candidates_checked, body)
       values (now() + interval '1 hour', now(), now(), 99, '{"summary":{}, "repositories":[]}'::jsonb)`
    );
    const out = await h.rpc(null, 'get_discovery', {});
    assert.equal(out.report.candidates_checked, 99);
  });
});

describe('Phase 53 — who may clean up', () => {
  it('a signed-in person cannot run the clean-up', async () => {
    await assert.rejects(h.rpc(ann, 'purge_discovery', {}));
  });

  it('a visitor cannot run the clean-up', async () => {
    await assert.rejects(h.rpc(null, 'purge_discovery', {}));
  });
});

describe('Phase 53 — old reports are removed after one week', () => {
  it('reports older than 7 days go; newer ones stay', async () => {
    await h.sql(
      `insert into oss_reports (run_at, window_from, window_to, candidates_checked, body)
       values (now() - interval '10 days', now(), now(), 7, '{"repositories":[]}'::jsonb),
              (now() - interval '1 day', now(), now(), 7, '{"repositories":[]}'::jsonb)`
    );
    const before = await h.sql("select count(*)::int as n from oss_reports where run_at < now() - interval '7 days'");
    assert.ok(before[0].n >= 1);
    await h.sql("select purge_discovery()");
    const after = await h.sql("select count(*)::int as n from oss_reports where run_at < now() - interval '7 days'");
    assert.equal(after[0].n, 0);
    const recent = await h.sql("select count(*)::int as n from oss_reports where run_at >= now() - interval '7 days'");
    assert.ok(recent[0].n >= 1, 'the reports from the last week are still there');
  });

  it('repeat-history rows older than 7 days go too; newer ones stay', async () => {
    await h.sql(
      `insert into oss_repo_history (url, first_reported, last_reported, stars_at_report, pushed_at)
       values ('https://github.com/acme/old-one', now() - interval '10 days', now() - interval '10 days', 5, null),
              ('https://github.com/acme/new-one', now(), now(), 5, null)
       on conflict (url) do nothing`
    );
    await h.sql("select purge_discovery()");
    const old = await h.sql("select count(*)::int as n from oss_repo_history where url = 'https://github.com/acme/old-one'");
    assert.equal(old[0].n, 0, 'the old history row is gone');
    const fresh = await h.sql("select count(*)::int as n from oss_repo_history where url = 'https://github.com/acme/new-one'");
    assert.equal(fresh[0].n, 1, 'the recent history row stays');
  });
});
