/**
 * Phase 25: the local stand-in for Supabase (scripts/cloud-dev-server.mjs). It exists so the online features can be
 * tried and tested on one computer with no Supabase account. It speaks the same web calls the app makes (sign-up,
 * sign-in, function calls), and runs the real migrations in a real Postgres, so the rules are the real rules.
 * These tests keep it honest: it must behave like the real thing where the app can tell the difference.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');

let server, base;
const post = (p, body, token) => fetch(`${base}${p}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', apikey: 'anon-key-for-tests-only-0123456789', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body ?? {})
});

before(async () => {
  const { startDevBackend } = await import(pathToFileURL(path.join(rootDir, 'scripts', 'cloud-dev-server.mjs')).href);
  server = await startDevBackend({ port: 0, quiet: true });
  base = `http://127.0.0.1:${server.port}`;
});
after(async () => { await server.close(); });

describe('Phase 25 — local backend: sign-up and sign-in', () => {
  it('signs a new person up and returns a session the app can keep', async () => {
    const res = await post('/auth/v1/signup', { email: 'new@example.test', password: 'a-good-password' });
    assert.equal(res.status, 200);
    const session = await res.json();
    assert.ok(session.access_token && session.refresh_token);
    assert.equal(session.token_type, 'bearer');
    assert.equal(session.user.email, 'new@example.test');
    assert.ok(session.expires_at > Date.now() / 1000);
  });

  it('refuses a second sign-up with the same email, and a short password', async () => {
    assert.equal((await post('/auth/v1/signup', { email: 'new@example.test', password: 'another-password' })).status, 422);
    assert.equal((await post('/auth/v1/signup', { email: 'short@example.test', password: '123' })).status, 422);
  });

  it('signs in with the right password only', async () => {
    const ok = await post('/auth/v1/token?grant_type=password', { email: 'new@example.test', password: 'a-good-password' });
    assert.equal(ok.status, 200);
    assert.ok((await ok.json()).access_token);
    const wrong = await post('/auth/v1/token?grant_type=password', { email: 'new@example.test', password: 'nope-nope-nope' });
    assert.equal(wrong.status, 400);
    assert.match((await wrong.json()).error_description, /invalid login credentials/i);
  });

  it('keeps a session alive when it is refreshed', async () => {
    const session = await (await post('/auth/v1/signup', { email: 'refresh@example.test', password: 'a-good-password' })).json();
    const again = await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
    assert.equal(again.status, 200);
    assert.equal((await again.json()).user.id, session.user.id);
  });
});

describe('Phase 25 — local backend: calling the database functions', () => {
  it('runs a function as the signed-in person and returns its JSON', async () => {
    const session = await (await post('/auth/v1/signup', { email: 'maker@example.test', password: 'a-good-password' })).json();
    const made = await post('/rest/v1/rpc/create_form', { p_title: 'Hello', p_questions: [{ q: 'Hi?', kind: 'short' }] }, session.access_token);
    assert.equal(made.status, 200);
    const { id } = await made.json();
    assert.match(id, /^[a-z2-9]{8}$/);
    const mine = await (await post('/rest/v1/rpc/my_forms', {}, session.access_token)).json();
    assert.equal(mine[0].id, id);
  });

  it('answers a refused request with the short code the app expects, as the real API does', async () => {
    const session = await (await post('/auth/v1/signup', { email: 'asker@example.test', password: 'a-good-password' })).json();
    const res = await post('/rest/v1/rpc/get_form', { p_id: 'zzzzzzzz' }, session.access_token);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.message, 'not_found');
    assert.equal(body.code, 'P0001');
  });

  it('does not let a signed-out caller reach a signed-in function', async () => {
    const denied = await post('/rest/v1/rpc/my_forms', {});
    assert.equal(denied.status, 403);
    assert.match((await denied.json()).message, /permission denied/);
  });

  it('knows nothing about a function that does not exist', async () => {
    const session = await (await post('/auth/v1/signup', { email: 'lost@example.test', password: 'a-good-password' })).json();
    const res = await post('/rest/v1/rpc/no_such_function', {}, session.access_token);
    assert.ok(res.status >= 400);
  });

  it('answers the browser\'s permission check (CORS) for any page on this computer', async () => {
    const res = await fetch(`${base}/rest/v1/rpc/my_forms`, { method: 'OPTIONS', headers: { origin: 'http://localhost:3400', 'access-control-request-method': 'POST' } });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:3400');
  });
});

describe('Phase 25 — local backend: safety', () => {
  it('only listens on this computer, never on the network', () => {
    assert.equal(server.host, '127.0.0.1');
  });

  it('the test-only database door is closed unless the server was started for tests', async () => {
    const res = await post('/__admin/sql', { text: 'select 1' });
    assert.equal(res.status, 404);
  });
});

describe('Phase 25 — the app accepts a local backend address', () => {
  const require = createRequire(import.meta.url);
  const makeJiti = () => require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename, { requireCache: false, cache: false });

  const configured = (url) => {
    const saved = { u: process.env.NEXT_PUBLIC_SUPABASE_URL, k: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY };
    process.env.NEXT_PUBLIC_SUPABASE_URL = url;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-for-tests-only-0123456789';
    try {
      return makeJiti()(path.resolve(rootDir, 'apps/web/lib/env.ts')).isSupabaseConfigured;
    } finally {
      process.env.NEXT_PUBLIC_SUPABASE_URL = saved.u ?? ''; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = saved.k ?? '';
    }
  };

  it('accepts https anywhere and plain http only for this computer', () => {
    assert.equal(configured('https://abcdefghij.supabase.co'), true);
    assert.equal(configured('http://127.0.0.1:54321'), true);
    assert.equal(configured('http://localhost:54321'), true);
    assert.equal(configured('http://example.com'), false);
    assert.equal(configured('http://192.168.1.20:54321'), false);
    assert.equal(configured('http://localhost.evil.example'), false);
    assert.equal(configured(''), false);
  });
});

describe('Phase 25 — the security policy only loosens for a local backend', () => {
  const require2 = createRequire(import.meta.url);
  const policyFor = async (url) => {
    const saved = process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = url;
    try {
      const file = path.resolve(rootDir, 'apps/web/next.config.js');
      delete require2.cache[file];
      const config = require2(file);
      const headers = await config.headers();
      const all = headers.flatMap((h) => h.headers);
      return all.find((h) => h.key === 'Content-Security-Policy').value;
    } finally {
      if (saved === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = saved;
    }
  };

  it('a normal build lets the page talk only to itself and to its own database, not to any https address', async () => {
    const csp = await policyFor('https://abcdefghij.supabase.co');
    assert.match(csp, /connect-src 'self' https:\/\/abcdefghij\.supabase\.co wss:\/\/abcdefghij\.supabase\.co;/);
    assert.ok(!/connect-src[^;]*\s(https:|wss:)(\s|;)/.test(csp), 'no blanket https: or wss: in connect-src');
    assert.ok(!/http:\/\//.test(csp));
  });

  it('a build with no database set lets the page talk only to itself', async () => {
    assert.match(await policyFor(''), /connect-src 'self';/);
  });

  it('a build for the local backend also allows exactly that address', async () => {
    const csp = await policyFor('http://127.0.0.1:54321');
    assert.match(csp, /connect-src 'self' http:\/\/127\.0\.0\.1:54321;/);
    assert.ok(!/connect-src[^;]*\s(https:|wss:)(\s|;)/.test(csp));
  });

  it('a stranger\'s http address is never added', async () => {
    for (const url of ['http://example.com', 'http://192.168.1.5:54321', 'http://localhost.evil.example']) {
      assert.ok(!/http:\/\//.test(await policyFor(url)), url);
    }
  });
});
