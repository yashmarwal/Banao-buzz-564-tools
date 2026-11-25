// @ts-nocheck: tests run through Playwright's own loader; the harness is plain JavaScript.
import type { BrowserContext } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Stands in for Supabase in the browser. The build under test believes Supabase lives at SHIM_URL; every call to it
 * is answered here from a real embedded Postgres that has run all the migrations, as the person whose login the call
 * carries. So the screens, the functions and the security rules are the real ones. Only the network is stood in for.
 * One database per worker; tests make their own users, so they never meet.
 */
export const SHIM_URL = 'https://shim.supabase.test';
const AUTH_KEY = 'banao_supabase_auth_token';

// The harness is an ES module. Playwright's loader would turn a normal import into a CommonJS require, so load it with
// a real dynamic import that the loader does not rewrite.
const importModule = new Function('url', 'return import(url)') as (url: string) => Promise<any>;
let database: Promise<any> | null = null;
export const db = () => (database ??= importModule(pathToFileURL(path.resolve(__dirname, '../../scripts/lib/pg-harness.mjs')).href).then((m) => m.createDb()));

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');

export interface TestUser { id: string; email: string; name: string; session: object }

/** A new signed-up person with a session the app will accept as "signed in". */
export async function newUser(label = 'user'): Promise<TestUser> {
  const h = await db();
  const name = `${label}-${randomBytes(3).toString('hex')}`;
  const email = `${name}@example.test`;
  const id = await h.user(name, email);
  const expires = Math.floor(Date.now() / 1000) + 60 * 60 * 24;
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, role: 'authenticated', exp: expires, aud: 'authenticated' })}.sig`;
  const session = {
    access_token: token, token_type: 'bearer', expires_in: 86400, expires_at: expires, refresh_token: `r-${name}`,
    user: { id, aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }
  };
  return { id, email, name, session };
}

/** Make every page in this browser context start signed in as this person. */
export async function signInAs(context: BrowserContext, user: TestUser) {
  await context.addInitScript(([key, value]) => { try { localStorage.setItem(key, value); } catch { /* ignore */ } }, [AUTH_KEY, JSON.stringify(user.session)]);
}

function subjectOf(authorization: string): string | null {
  const token = authorization.replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3) return null; // the anonymous key is not a person
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch { return null; }
}

export async function installShim(context: BrowserContext) {
  await context.route(`${SHIM_URL}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      'access-control-allow-origin': request.headers().origin ?? '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'access-control-allow-credentials': 'true',
      'content-type': 'application/json'
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });

    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)$/);
    if (rpc) {
      const h = await db();
      const args = request.method() === 'POST' ? (request.postDataJSON() ?? {}) : {};
      try {
        const data = await h.rpc(subjectOf(request.headers().authorization ?? ''), rpc[1], args);
        return route.fulfill({ status: 200, headers, body: JSON.stringify(data) });
      } catch (err: any) {
        // PostgREST's shapes: a raised error is 400 with the message and detail; a missing grant is 403.
        const denied = err.code === '42501' || /permission denied/i.test(err.message);
        return route.fulfill({
          status: denied ? 403 : 400, headers,
          body: JSON.stringify({ code: err.code ?? 'P0001', message: err.message, details: err.detail ?? null, hint: null })
        });
      }
    }
    // Anything else (sign-in endpoints, tables) is not part of what these tests exercise.
    return route.fulfill({ status: 404, headers, body: JSON.stringify({ message: 'not found in the test shim' }) });
  });
}

/** Run SQL as the database owner, for set-up and for reading what is really stored. */
export async function sql(text: string, params: unknown[] = []) {
  return (await db()).sql(text, params);
}
