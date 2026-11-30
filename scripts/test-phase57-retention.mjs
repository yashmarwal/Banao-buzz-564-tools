/**
 * Phase 57: the open-source report keeps one week of reports and repeat history, then removes them. The repeat rule
 * follows the same week, so a project can come back after it has aged out. Nothing older than a week is kept.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const D = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/discovery.ts'));
const migration = fs.readFileSync(path.resolve(rootDir, 'supabase/migrations/20261202000000_discovery.sql'), 'utf8');

describe('Phase 57 — one week of retention', () => {
  it('the retention is seven days, and the repeat rule follows it', () => {
    assert.equal(D.RETENTION_DAYS, 7);
    assert.equal(D.REPEAT_AFTER_DAYS, D.RETENTION_DAYS);
  });

  it('the clean-up removes reports and repeat history older than seven days, and nothing says ninety', () => {
    assert.match(migration, /DELETE FROM public\.oss_reports WHERE run_at < now\(\) - interval '7 days'/);
    assert.match(migration, /DELETE FROM public\.oss_repo_history WHERE last_reported < now\(\) - interval '7 days'/);
    assert.doesNotMatch(migration, /90 days/);
  });
});
