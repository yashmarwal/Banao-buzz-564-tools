'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { devAuthBypass } from '@/lib/env';
import { UserProfile, FeatureUsageMetric } from '@banao/shared-types';

export const STORAGE_KEY_USAGE = 'banao_usage_v1';
export const LEGACY_STORAGE_KEY_METRICS = 'banao_usage_metrics';
export const LEGACY_STORAGE_KEY_DICT = 'banao_local_tool_usage';

export function loadLocalUsage(): FeatureUsageMetric[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }

    // Migrate from legacy keys if present
    const migratedMap = new Map<string, FeatureUsageMetric>();

    // 1. Check legacy banao_usage_metrics
    const rawLegacyMetrics = localStorage.getItem(LEGACY_STORAGE_KEY_METRICS);
    if (rawLegacyMetrics) {
      try {
        const parsed = JSON.parse(rawLegacyMetrics);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const toolId = item.toolId || item.featureName;
            if (!toolId) continue;
            const count = Number(item.usageCount || item.executionCount || 1);
            const categoryId = item.categoryId || item.category || 'general';
            const lastUsedAt = item.lastUsedAt || new Date().toISOString();
            migratedMap.set(toolId, {
              toolId,
              categoryId,
              usageCount: count,
              lastUsedAt
            });
          }
        }
      } catch {}
    }

    // 2. Check legacy banao_local_tool_usage ({ [toolId]: number })
    const rawLegacyDict = localStorage.getItem(LEGACY_STORAGE_KEY_DICT);
    if (rawLegacyDict) {
      try {
        const parsed = JSON.parse(rawLegacyDict);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [toolId, count] of Object.entries(parsed)) {
            const num = Number(count) || 1;
            const existing = migratedMap.get(toolId);
            if (existing) {
              existing.usageCount = Math.max(existing.usageCount, num);
            } else {
              migratedMap.set(toolId, {
                toolId,
                categoryId: 'general',
                usageCount: num,
                lastUsedAt: new Date().toISOString()
              });
            }
          }
        }
      } catch {}
    }

    if (migratedMap.size > 0) {
      const migrated = Array.from(migratedMap.values());
      localStorage.setItem(STORAGE_KEY_USAGE, JSON.stringify(migrated));
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY_METRICS);
        localStorage.removeItem(LEGACY_STORAGE_KEY_DICT);
      } catch {}
      return migrated;
    }

    return [];
  } catch {
    return [];
  }
}

export function saveLocalUsage(metrics: FeatureUsageMetric[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_USAGE, JSON.stringify(metrics));
  } catch {}
}

export interface AuthContextType {
  user: UserProfile | null;
  isSignedIn: boolean;
  /** True when Run is allowed: signed in, or local-dev bypass. */
  canRun: boolean;
  loading: boolean;
  isConfigured: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  /** Call first in every Run handler. false = blocked (modal opened), true = go. */
  requireAuth: () => boolean;
  signUpWithPassword: (email: string, password: string) => Promise<{ error?: string; message?: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  /** True after a password-reset email link is opened; the modal then asks for a new password. */
  recoveryMode: boolean;
  resetPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  usageMetrics: FeatureUsageMetric[];
  recordToolUsage: (toolId: string, categoryId: string) => Promise<void>;
}

const NOT_CONFIGURED = "Sign-in isn't set up yet.";

const AuthContext = createContext<AuthContextType>({
  user: null,
  isSignedIn: false,
  canRun: false,
  loading: true,
  isConfigured: false,
  authModalOpen: false,
  openAuthModal: () => {},
  closeAuthModal: () => {},
  requireAuth: () => false,
  signUpWithPassword: async () => ({}),
  signInWithPassword: async () => ({}),
  signInWithGoogle: async () => ({}),
  recoveryMode: false,
  resetPassword: async () => ({}),
  updatePassword: async () => ({}),
  signOut: async () => {},
  usageMetrics: [],
  recordToolUsage: async () => {}
});

function toProfile(u: User): UserProfile {
  return {
    id: u.id,
    email: u.email || '',
    displayName: u.user_metadata?.full_name || u.email?.split('@')[0] || 'User',
    avatarUrl: u.user_metadata?.avatar_url,
    themePreference: 'light',
    createdAt: u.created_at
  };
}

const AUTH_STORAGE_KEY = 'banao_supabase_auth_token';

/**
 * Session -> profile. This is an offline PWA: with no network an expired access token
 * can't refresh and getSession() returns null, so fall back to the user in the stored
 * session instead of locking a signed-in person out of every tool.
 */
function resolveUser(session: Session | null): UserProfile | null {
  if (session?.user) return toProfile(session.user);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    try {
      const stored = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null');
      if (stored?.user) return toProfile(stored.user as User);
    } catch {}
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [recoveryMode, setRecoveryMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [usageMetrics, setUsageMetrics] = useState<FeatureUsageMetric[]>([]);

  const isSignedIn = user !== null;
  const canRun = isSignedIn || devAuthBypass;

  // Load initial local usage
  useEffect(() => {
    setUsageMetrics(loadLocalUsage());
  }, []);

  // Supabase Auth listener & session management
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(resolveUser(session));
      setLoading(false);
    }).catch(() => {
      setUser(resolveUser(null));
      setLoading(false);
    });

    // Fires on OAuth/email-confirm redirects, token refresh, password recovery and sign out.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(resolveUser(session));
      setLoading(false);
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setAuthModalOpen(true);
      } else if (session?.user) {
        setAuthModalOpen(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const requireAuth = useCallback(() => {
    if (canRun) return true;
    // Session still resolving: don't flash the modal at someone who is signed in.
    if (loading && isSupabaseConfigured) return false;
    setAuthModalOpen(true);
    return false;
  }, [canRun, loading]);

  const signUpWithPassword = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) return { error: 'Please enter a valid email address.' };
    if (password.length < 8) return { error: 'Password must be at least 8 characters.' };
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: window.location.href }
    });
    if (error) return { error: error.message };
    // Supabase answers an already-registered email with a user that has no identities.
    if (data.user && data.user.identities?.length === 0) {
      return { error: 'That email already has an account. Sign in instead.' };
    }
    // Email confirmation on: no session until the link is opened. Not signed in yet.
    if (!data.session) return { message: 'Check your email to confirm your account' };
    return {};
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) return { error: 'Enter your email and password.' };
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

    const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    return error ? { error: error.message } : {};
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href }
    });
    return error ? { error: error.message } : {};
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) return { error: 'Enter your email first.' };
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: window.location.href
    });
    if (error) return { error: error.message };
    return { message: 'If that email has an account, a reset link is on its way.' };
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (password.length < 8) return { error: 'Password must be at least 8 characters.' };
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };
    setRecoveryMode(false);
    setAuthModalOpen(false);
    return {};
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch {}
    }
  }, []);

  /**
   * Local-first usage counter; signed-in users also sync the atomic counter to Supabase.
   */
  const recordToolUsage = useCallback(async (toolId: string, categoryId: string) => {
    if (!toolId) return;

    setUsageMetrics(prev => {
      const existingIndex = prev.findIndex(m => m.toolId === toolId);
      let next: FeatureUsageMetric[];
      const nowIso = new Date().toISOString();

      if (existingIndex >= 0) {
        next = prev.map((m, idx) =>
          idx === existingIndex
            ? { ...m, usageCount: m.usageCount + 1, lastUsedAt: nowIso, categoryId: categoryId || m.categoryId }
            : m
        );
      } else {
        next = [
          ...prev,
          { toolId, categoryId: categoryId || 'general', usageCount: 1, lastUsedAt: nowIso }
        ];
      }

      saveLocalUsage(next);
      return next;
    });

    if (user && isSupabaseConfigured) {
      try {
        await supabase.rpc('increment_tool_usage', {
          p_tool_id: toolId,
          p_category_id: categoryId || 'general',
          p_delta: 1
        });
      } catch {
        // Offline: the local counter is preserved.
      }
    }
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user,
      isSignedIn,
      canRun,
      loading,
      isConfigured: isSupabaseConfigured,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      signUpWithPassword,
      signInWithPassword,
      signInWithGoogle,
      recoveryMode,
      resetPassword,
      updatePassword,
      signOut,
      usageMetrics,
      recordToolUsage
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
