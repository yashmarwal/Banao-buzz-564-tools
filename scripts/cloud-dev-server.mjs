/**
 * A local stand-in for Supabase, for trying and testing the online features on one computer with no account.
 *
 *   - Real Postgres (PGlite, in memory) with every migration applied, so the rules are the real rules.
 *   - The few web calls the app makes: sign-up, sign-in, refresh, and database function calls, with Supabase's shapes.
 *   - Listens on this computer only (127.0.0.1). Everything is kept in memory and gone when it stops.
 *   - NOT for real use: passwords are held in memory and tokens are not signed. Real sign-in is Supabase's job.
 *
 * Run it with `pnpm dev:cloud`. The browser tests start it too.
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createDb } from './lib/pg-harness.mjs';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const TOKEN_SECONDS = 60 * 60 * 24;

export async function startDevBackend({ port = Number(process.env.CLOUD_DEV_PORT || 54321), quiet = false, admin = process.env.CLOUD_DEV_ADMIN === '1' } = {}) {
  const harness = await createDb();
  const accounts = new Map(); // email -> { id, password, refresh }
  const byRefresh = new Map(); // refresh token -> email
  const host = '127.0.0.1';

  const userOf = (email, id) => ({
    id, aud: 'authenticated', role: 'authenticated', email, email_confirmed_at: new Date().toISOString(),
    app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, identities: [], created_at: new Date().toISOString()
  });

  const sessionFor = (email) => {
    const account = accounts.get(email);
    const expires = Math.floor(Date.now() / 1000) + TOKEN_SECONDS;
    const access = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: account.id, role: 'authenticated', aud: 'authenticated', email, exp: expires })}.dev`;
    const refresh = crypto.randomBytes(12).toString('hex');
    byRefresh.set(refresh, email);
    return { access_token: access, token_type: 'bearer', expires_in: TOKEN_SECONDS, expires_at: expires, refresh_token: refresh, user: userOf(email, account.id) };
  };

  const subjectOf = (authorization = '') => {
    const parts = authorization.replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3) return null; // the anonymous key is not a person
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
      return typeof payload.sub === 'string' && /^[0-9a-f-]{36}$/i.test(payload.sub) ? payload.sub : null;
    } catch { return null; }
  };

  const readBody = (req) => new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch { resolve({}); } });
  });

  const send = (res, status, body, headers) => {
    res.writeHead(status, { 'content-type': 'application/json', ...headers });
    res.end(body === undefined ? '' : JSON.stringify(body));
  };

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const cors = {
      'access-control-allow-origin': origin ?? '*',
      'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'access-control-allow-credentials': 'true',
      vary: 'origin'
    };
    const url = new URL(req.url, `http://${host}`);
    try {
      if (req.method === 'OPTIONS') return send(res, 204, undefined, cors);
      if (url.pathname === '/__health') return send(res, 200, { ok: true }, cors);

      // ---- sign-up, sign-in, refresh (just enough for supabase-js)
      if (url.pathname === '/auth/v1/signup' && req.method === 'POST') {
        const { email: rawEmail, password } = await readBody(req);
        const email = String(rawEmail ?? '').trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 422, { code: 422, error_code: 'validation_failed', msg: 'Unable to validate email address: invalid format' }, cors);
        if (typeof password !== 'string' || password.length < 6) return send(res, 422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters.' }, cors);
        if (accounts.has(email)) return send(res, 422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' }, cors);
        const id = await harness.user(email, email);
        accounts.set(email, { id, password });
        return send(res, 200, sessionFor(email), cors);
      }
      if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
        const body = await readBody(req);
        const grant = url.searchParams.get('grant_type');
        if (grant === 'password') {
          const email = String(body.email ?? '').trim().toLowerCase();
          if (!accounts.has(email) || accounts.get(email).password !== body.password) {
            return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, cors);
          }
          return send(res, 200, sessionFor(email), cors);
        }
        if (grant === 'refresh_token') {
          const email = byRefresh.get(body.refresh_token);
          if (!email) return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token', code: 400, msg: 'Invalid Refresh Token' }, cors);
          return send(res, 200, sessionFor(email), cors);
        }
        return send(res, 400, { error: 'unsupported_grant_type', msg: 'Not supported by the local backend' }, cors);
      }
      if (url.pathname === '/auth/v1/user' && req.method === 'GET') {
        const sub = subjectOf(req.headers.authorization);
        const email = [...accounts].find(([, a]) => a.id === sub)?.[0];
        return email ? send(res, 200, userOf(email, sub), cors) : send(res, 401, { code: 401, msg: 'Invalid token' }, cors);
      }
      if (url.pathname === '/auth/v1/logout') return send(res, 204, undefined, cors);

      // ---- database functions, the way PostgREST answers them
      const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)$/);
      if (rpc) {
        const args = req.method === 'POST' ? await readBody(req) : {};
        try {
          return send(res, 200, await harness.rpc(subjectOf(req.headers.authorization), rpc[1], args), cors);
        } catch (err) {
          const denied = err.code === '42501' || /permission denied/i.test(err.message);
          const missing = /does not exist|could not find the function/i.test(err.message);
          return send(res, denied ? 403 : missing ? 404 : 400, { code: err.code ?? 'P0001', message: err.message, details: err.detail ?? null, hint: null }, cors);
        }
      }

      // ---- test-only: run SQL as the database owner (enabled only when asked)
      if (admin && url.pathname === '/__admin/sql' && req.method === 'POST') {
        const { text, params } = await readBody(req);
        return send(res, 200, await harness.sql(text, params ?? []), cors);
      }
      return send(res, 404, { message: 'not found in the local backend' }, cors);
    } catch (err) {
      return send(res, 500, { message: String(err?.message ?? err) }, cors);
    }
  });

  await new Promise((resolve) => server.listen(port, host, resolve));
  const actualPort = server.address().port;
  if (!quiet) console.log(`Local backend ready at http://${host}:${actualPort} (real Postgres, every migration applied, kept in memory)`);
  return {
    host,
    port: actualPort,
    close: async () => { await new Promise((resolve) => server.close(resolve)); await harness.close(); }
  };
}

// Run directly: `node scripts/cloud-dev-server.mjs`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await startDevBackend();
  const stop = async () => { await server.close(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
