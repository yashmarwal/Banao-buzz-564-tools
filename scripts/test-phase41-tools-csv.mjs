/**
 * Phase 41: there is exactly one CSV in the project (docs/tools.csv), it lists exactly the live tools and nothing else,
 * and it matches the registry that the website, sitemap and other tests use.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url);
const { READY_TOOLS } = jiti(path.resolve(root, 'packages/tool-registry/src/index.ts'));

function parseCsv(text) {
  const rows = []; let row = []; let field = ''; let quoted = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"' && t[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(field); field = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

function csvFiles(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.next-cloud', '.next-dev', '.git', 'test-results', 'playwright-report'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) csvFiles(full, out);
    else if (/\.csv$/i.test(e.name)) out.push(path.relative(root, full).replace(/\\/g, '/'));
  }
  return out;
}

describe('Phase 41 — one CSV of the live tools', () => {
  it('docs/tools.csv is the only CSV in the project', () => {
    assert.deepEqual(csvFiles(root), ['docs/tools.csv']);
  });

  it('lists exactly the live tools: every one of them, and nothing that is hidden or rejected', () => {
    const rows = parseCsv(fs.readFileSync(path.join(root, 'docs/tools.csv'), 'utf8'));
    const live = new Set(READY_TOOLS.map((t) => t.slug));
    assert.equal(rows.length, live.size);
    assert.deepEqual(new Set(rows.map((r) => r.slug)), live);
    assert.equal(new Set(rows.map((r) => r.slug)).size, rows.length, 'a tool is listed twice');
  });

  it('every row is complete and matches the registry word for word', () => {
    const rows = parseCsv(fs.readFileSync(path.join(root, 'docs/tools.csv'), 'utf8'));
    const bySlug = new Map(READY_TOOLS.map((t) => [t.slug, t]));
    for (const r of rows) {
      const t = bySlug.get(r.slug);
      assert.equal(r.title, t.title.replace(/\s+/g, ' ').trim(), r.slug);
      assert.equal(r.description, t.description.replace(/\s+/g, ' ').trim(), r.slug);
      assert.equal(r.address, `/tool/${r.slug}`);
      assert.ok(r.group && r.runs, `${r.slug} has a blank column`);
      assert.match(r.runs, /^(on your device|needs internet \(public data\))$/);
    }
  });

  it('re-running the exporter changes nothing (the file is what the registry says today)', () => {
    const before = fs.readFileSync(path.join(root, 'docs/tools.csv'), 'utf8');
    execFileSync(process.execPath, [path.join(root, 'scripts/export-tools-csv.mjs')], { cwd: root });
    assert.equal(fs.readFileSync(path.join(root, 'docs/tools.csv'), 'utf8'), before);
  });

  it('no script or document still points at the old CSV files', () => {
    const old = ['banao-buzz-564-tool-audit.csv', 'AUDIT.csv', 'LAUNCH-SET.csv'];
    const hits = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', '.next', '.next-cloud', '.next-dev', '.git', 'test-results'].includes(e.name)) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(mjs|js|ts|tsx|json|md)$/.test(e.name) && !full.endsWith('test-phase41-tools-csv.mjs')) {
          const text = fs.readFileSync(full, 'utf8');
          if (old.some((o) => text.includes(o))) hits.push(path.relative(root, full).replace(/\\/g, '/'));
        }
      }
    };
    for (const d of ['scripts', 'docs', 'apps', 'packages', 'tests']) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));
    assert.deepEqual(hits, []);
  });
});
