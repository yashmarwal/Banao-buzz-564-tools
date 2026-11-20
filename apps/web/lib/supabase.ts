import { createClient } from '@supabase/supabase-js';

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  rawUrl &&
  rawKey &&
  !rawUrl.includes('your-project') &&
  !rawUrl.includes('demo-project') &&
  rawUrl.startsWith('https://')
);

// Fallback dummy credentials to prevent @supabase/supabase-js constructor crashes
const safeUrl = isSupabaseConfigured ? rawUrl : 'https://ephemeral-local-sandbox.supabase.co';
const safeKey = isSupabaseConfigured ? rawKey : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.ephemeral_local_key';

export const supabase = createClient(safeUrl, safeKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Local Ephemeral Auth & Telemetry Sandbox
export const localAuth = {
  getUser: () => {
    if (typeof window === 'undefined') return null;
    try {
      const stored = localStorage.getItem('banao_local_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  signIn: (email: string, displayName?: string) => {
    if (typeof window === 'undefined') return null;
    const user = {
      id: 'local-ephemeral-user-001',
      email: email || 'developer@banaobuzz.local',
      displayName: displayName || email?.split('@')[0] || 'Local Artisan',
      mode: 'Local Ephemeral Sandbox (Zero Server Upload)',
      created_at: new Date().toISOString(),
    };
    try {
      localStorage.setItem('banao_local_user', JSON.stringify(user));
    } catch {}
    return user;
  },

  signOut: () => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem('banao_local_user');
    } catch {}
  },

  getMostUsedTools: (): { toolSlug: string; usageCount: number }[] => {
    if (typeof window === 'undefined') return [];
    try {
      const store = JSON.parse(localStorage.getItem('banao_local_tool_usage') || '{}');
      return Object.entries(store)
        .map(([toolSlug, count]) => ({ toolSlug, usageCount: Number(count) }))
        .sort((a, b) => b.usageCount - a.usageCount);
    } catch {
      return [];
    }
  },
};
