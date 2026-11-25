import { cache } from 'react';
import { env } from '@/lib/env';
import type { PublicLanding } from './landing';

/**
 * Reads a public landing page on the server, so the page arrives as finished HTML (search engines and link previews
 * see it). Anyone may read a live page without an account, so this uses only the public key. Any failure is "no page".
 * Cached for the length of one request, so the page and its title do not ask twice.
 */
export const fetchPublicLanding = cache(async (slug: string): Promise<PublicLanding | null> => {
  if (!env.supabaseUrl || !env.supabaseAnonKey) return null;
  if (!/^[a-zA-Z0-9-]{1,40}$/.test(slug)) return null; // never pass odd input on
  try {
    const res = await fetch(`${env.supabaseUrl}/rest/v1/rpc/get_landing`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: env.supabaseAnonKey, authorization: `Bearer ${env.supabaseAnonKey}` },
      body: JSON.stringify({ p_slug: slug }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicLanding;
  } catch {
    return null;
  }
});
