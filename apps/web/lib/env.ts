/**
 * Environment Variables & Startup Configuration Validator
 * Enforces real credentials, zero mock tokens, and graceful guest-mode degradation.
 */

export interface AppEnvConfig {
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  isSupabaseConfigured: boolean;
  appUrl: string;
}

function parseEnv(): AppEnvConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000')
  ).trim();

  // Validate placeholder tokens
  const isPlaceholderUrl = !rawUrl || rawUrl.includes('your-project') || rawUrl.includes('demo-project');
  const isPlaceholderKey = !rawKey || rawKey.includes('your-anon-key') || rawKey === 'dummy_key';

  if (!isPlaceholderUrl && isPlaceholderKey) {
    console.warn('[Env] NEXT_PUBLIC_SUPABASE_URL provided without a valid NEXT_PUBLIC_SUPABASE_ANON_KEY. Falling back to guest mode.');
  }

  const isConfigured = Boolean(
    !isPlaceholderUrl &&
    !isPlaceholderKey &&
    rawUrl.startsWith('https://') &&
    rawKey.length > 20
  );

  return {
    supabaseUrl: isConfigured ? rawUrl : null,
    supabaseAnonKey: isConfigured ? rawKey : null,
    isSupabaseConfigured: isConfigured,
    appUrl
  };
}

export const env: AppEnvConfig = parseEnv();
export const isSupabaseConfigured = env.isSupabaseConfigured;

/**
 * Local-dev escape hatch: `next dev` with no Supabase keys lets tools run so the
 * UI can be built and tested before auth is wired up. In a production build it is
 * false (unconfigured auth blocks Run with a clear message) unless the build was
 * made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 for Playwright. Either way it is never
 * true once Supabase is configured.
 */
export const devAuthBypass =
  (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_E2E_AUTH_BYPASS === '1') && !isSupabaseConfigured;
