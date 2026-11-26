/**
 * Writes docs/tools.csv: the ONE list of the tools that are live on the site, straight from the tool registry (the same
 * list the website, the sitemap and the tests use), so it can never go out of date. Run it after adding or removing a tool:
 *   node scripts/export-tools-csv.mjs
 * A test (phase 41) fails if this file and the registry ever disagree.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url);
const { READY_TOOLS, USER_CATEGORIES, getUserCategoryForTool } = jiti(path.resolve(root, 'packages/tool-registry/src/index.ts'));

const groups = new Map(USER_CATEGORIES.map((c) => [c.id, c.name]));
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\s+/g, ' ').trim()}"`;

export const COLUMNS = ['slug', 'title', 'group', 'description', 'runs', 'address'];

export function buildRows() {
  return [...READY_TOOLS]
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((t) => ({
      slug: t.slug,
      title: t.title,
      group: groups.get(getUserCategoryForTool(t)) ?? t.category,
      description: t.description,
      runs: t.isOnline ? 'needs internet (public data)' : 'on your device',
      address: `/tool/${t.slug}`
    }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = buildRows();
  const out = path.join(root, 'docs', 'tools.csv');
  fs.writeFileSync(out, '﻿' + [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => esc(r[c])).join(','))].join('\n') + '\n', 'utf8');
  console.log(`wrote docs/tools.csv: ${rows.length} tools`);
}
