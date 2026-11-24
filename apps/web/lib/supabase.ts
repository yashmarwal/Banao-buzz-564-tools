import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';

export { isSupabaseConfigured };

/**
 * Canonical Supabase Client
 * Initialized ONLY when valid HTTPS URL and Anon Key are present.
 * Zero mock credentials, zero fallback fake JWTs.
 */
function initializeSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }

  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'banao_supabase_auth_token'
    }
  });
}

const clientInstance = initializeSupabaseClient();

/**
 * Safe client export:
 * If Supabase is configured, returns real SupabaseClient.
 * If unconfigured, provides a safe non-crashing facade for guest usage.
 */
export const supabase = (clientInstance || {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe: () => {} } }
    }),
    signUp: async () => ({
      data: { user: null, session: null },
      error: { message: 'Authentication is not configured on this installation.' }
    }),
    resetPasswordForEmail: async () => ({
      data: {},
      error: { message: 'Authentication is not configured on this installation.' }
    }),
    updateUser: async () => ({
      data: { user: null },
      error: { message: 'Authentication is not configured on this installation.' }
    }),
    signInWithPassword: async () => ({
      data: { user: null, session: null },
      error: { message: 'Authentication is not configured on this installation.' }
    }),
    signInWithOAuth: async () => ({
      data: { provider: 'google', url: null },
      error: { message: 'Authentication is not configured on this installation.' }
    }),
    signOut: async () => ({ error: null }),
    refreshSession: async () => ({ data: { session: null, user: null }, error: null })
  },
  rpc: async () => ({
    data: null,
    error: { message: 'Supabase is not configured' }
  })
}) as unknown as SupabaseClient;
