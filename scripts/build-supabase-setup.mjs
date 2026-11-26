/**
 * Joins every migration, in order, into ONE file to paste into the Supabase SQL editor (Database, SQL editor, New query).
 * The tests apply the same files in the same order on a real Postgres, so this is exactly what they check.
 *   node scripts/build-supabase-setup.mjs [output-path]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'supabase', 'migrations');
const out = process.argv[2] || path.join(root, 'supabase', 'setup-all.sql');

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const parts = [
  `-- Banao Buzz: everything the database needs, in one paste. Generated from supabase/migrations by scripts/build-supabase-setup.mjs.\n-- Safe to run again: every statement is written to be repeatable.\n`
];
for (const f of files) parts.push(`\n-- ==================================================================\n-- ${f}\n-- ==================================================================\n${fs.readFileSync(path.join(dir, f), 'utf8').trim()}\n`);
parts.push(`\n-- ==================================================================\n-- Last steps\n-- ==================================================================\n-- Hourly clean-up of expired data (needs the pg_cron extension: Database > Extensions). If it is off this just says so.\nselect cloud.schedule_purge();\n-- Make the API see the new functions straight away.\nnotify pgrst, 'reload schema';\n`);
fs.writeFileSync(out, parts.join(''), 'utf8');
console.log(`wrote ${path.relative(root, out)} (${files.length} migrations, ${fs.statSync(out).size} bytes)`);
