import type { BrowserContext } from '@playwright/test';
import { randomBytes } from 'node:crypto';

/**
 * Talks to the local backend (scripts/cloud-dev-server.mjs): a real Postgres with every migration applied, behind the
 * same web calls Supabase answers. The app under test is built to use it, so these tests exercise the real screens,
 * the real database functions and the real security rules, with real sign-up. Only the Supabase company is absent.
 * One backend serves every test; each test makes its own people, so they never meet.
 */
export const BACKEND = process.env.CLOUD_DEV_URL || 'http://127.0.0.1:54321';
const AUTH_KEY = 'banao_supabase_auth_token';
const ANON_KEY = 'anon-key-for-browser-tests-only-0123456789';

export interface TestUser { id: string; email: string; name: string; session: any }

/** Sign a brand new person up, the way the app does, and keep the session it gets back. */
export async function newUser(label = 'user'): Promise<TestUser> {
  const name = `${label}-${randomBytes(3).toString('hex')}`;
  const email = `${name}@example.test`;
  const res = await fetch(`${BACKEND}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON_KEY },
    body: JSON.stringify({ email, password: 'test-password-123' })
  });
  if (!res.ok) throw new Error(`could not sign up ${email}: ${res.status} ${await res.text()}`);
  const session = await res.json();
  return { id: session.user.id, email, name, session };
}

/** Make every page in this browser context start signed in as this person. */
export async function signInAs(context: BrowserContext, user: TestUser) {
  await context.addInitScript(([key, value]) => { try { localStorage.setItem(key, value); } catch { /* ignore */ } }, [AUTH_KEY, JSON.stringify(user.session)]);
}

/** Run SQL as the database owner, for set-up and for reading what is really stored. */
export async function sql(text: string, params: unknown[] = []): Promise<any[]> {
  const res = await fetch(`${BACKEND}/__admin/sql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, params })
  });
  if (!res.ok) throw new Error(`sql failed: ${res.status} ${await res.text()}`);
  return res.json();
}

/** Call a database function as a person, the way the app does (for checking what the server refuses). */
export async function callAs(user: TestUser, fn: string, args: Record<string, unknown> = {}) {
  const res = await fetch(`${BACKEND}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON_KEY, authorization: `Bearer ${user.session.access_token}` },
    body: JSON.stringify(args)
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}
