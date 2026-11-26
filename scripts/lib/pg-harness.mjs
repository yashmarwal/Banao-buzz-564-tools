/**
 * An embedded Postgres (PGlite) that behaves like Supabase for our purposes: the `auth` schema, the anon and
 * authenticated roles, and every migration applied in order. `rpc()` calls a database function the way Supabase's API
 * does: as one signed-in user (or as anonymous), in its own transaction, with the same errors coming back.
 * Used by the SQL tests and by the browser-test shim that stands in for Supabase.
 */
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const migrationsDir = path.resolve(here, '..', '..', 'supabase', 'migrations');

const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
  grant usage on schema public, auth to anon, authenticated;
  -- Supabase hands every new table, sequence and function in public to the API roles. Copying that here is what makes
  -- these tests honest: anything a migration forgets to close is then open, exactly as it would be on the real project.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export async function createDb({ upTo } = {}) {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (upTo && file > upTo) break;
    try {
      await db.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
    } catch (err) {
      err.message = `${file}: ${err.message}`;
      throw err;
    }
  }
  return new Harness(db);
}

export class Harness {
  constructor(db) {
    this.db = db;
    this.users = new Map();
  }

  /** A signed-up user: a row in auth.users (the profile trigger runs) and an id to call functions with. */
  async user(name = 'user', email) {
    if (this.users.has(name)) return this.users.get(name);
    const id = randomUUID();
    await this.db.query('insert into auth.users (id, email) values ($1, $2)', [id, email ?? `${name}@example.test`]);
    this.users.set(name, id);
    return id;
  }

  /**
   * Call `public.<fn>(named => args)` as `userId` (null = anonymous). Returns the function's JSON, like PostgREST.
   * Throws an Error whose message is the database's error message (our functions raise short codes such as limit_reached).
   */
  async rpc(userId, fn, args = {}) {
    if (!/^[a-z_][a-z0-9_]*$/.test(fn)) throw new Error(`bad function name ${fn}`);
    const keys = Object.keys(args);
    const params = keys.map((k) => {
      const v = args[k];
      return v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
    });
    const named = keys.map((k, i) => `"${k}" => $${i + 1}`).join(', ');
    return this.db.transaction(async (tx) => {
      await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
      await tx.query("select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', $2, true)", [userId ?? '', userId ? 'authenticated' : 'anon']);
      const res = await tx.query(`select public.${fn}(${named}) as r`, params);
      const value = res.rows[0]?.r;
      return typeof value === 'string' ? safeJson(value) : value ?? null;
    });
  }

  /** Run raw SQL as the database owner (for setting up or inspecting state in tests). */
  async sql(text, params = []) {
    return (await this.db.query(text, params)).rows;
  }

  /** Run raw SQL as a signed-in user, to prove direct table access is refused. */
  async sqlAs(userId, text, params = []) {
    return this.db.transaction(async (tx) => {
      await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? '']);
      return (await tx.query(text, params)).rows;
    });
  }

  async close() {
    await this.db.close();
  }
}

function safeJson(text) {
  try { return JSON.parse(text); } catch { return text; }
}
