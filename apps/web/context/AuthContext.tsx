'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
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
  isGuest: boolean;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string) => Promise<{ error?: string; message?: string }>;
  signUp: (email: string) => Promise<{ error?: string; message?: string }>;
  signInWithOtp: (email: string) => Promise<{ error?: string; message?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signInWithDemo: () => void;
  signOut: () => Promise<void>;
  usageMetrics: FeatureUsageMetric[];
  recordToolUsage: (toolId: string, categoryId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isGuest: true,
  loading: true,
  isConfigured: false,
  signIn: async () => ({}),
  signUp: async () => ({}),
  signInWithOtp: async () => ({}),
  signInWithGoogle: async () => ({}),
  signInWithDemo: () => {},
  signOut: async () => {},
  usageMetrics: [],
  recordToolUsage: async () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [usageMetrics, setUsageMetrics] = useState<FeatureUsageMetric[]>([]);

  // Load initial local usage
  useEffect(() => {
    setUsageMetrics(loadLocalUsage());
  }, []);

  // Supabase Auth listener & Session Management
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setIsGuest(true);
      return;
    }

    // Check for existing real session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        setUser({
          id: u.id,
          email: u.email || '',
          displayName: u.user_metadata?.full_name || u.email?.split('@')[0] || 'User',
          avatarUrl: u.user_metadata?.avatar_url,
          themePreference: 'light',
          createdAt: u.created_at
        });
        setIsGuest(false);
      } else {
        setUser(null);
        setIsGuest(true);
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
      setIsGuest(true);
    });

    // Subscribe to auth state updates (e.g. Magic Link click redirect, Token Refresh, Sign Out)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const u = session.user;
        setUser({
          id: u.id,
          email: u.email || '',
          displayName: u.user_metadata?.full_name || u.email?.split('@')[0] || 'User',
          avatarUrl: u.user_metadata?.avatar_url,
          themePreference: 'light',
          createdAt: u.created_at
        });
        setIsGuest(false);
      } else {
        setUser(null);
        setIsGuest(true);
      }
      setLoading(false);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  /**
   * Real Supabase Magic Link / OTP Sign-In
   * Does NOT mark the user as signed in until the email link is opened.
   */
  const signInWithOtp = useCallback(async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { error: 'Please enter a valid email address.' };
    }

    if (!isSupabaseConfigured) {
      return {
        error: 'Authentication is not configured on this installation. You can use all tools freely as a guest.'
      };
    }

    const redirectUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : undefined;

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        emailRedirectTo: redirectUrl
      }
    });

    if (error) {
      return { error: error.message };
    }

    return {
      message: 'Check your email for a sign-in link'
    };
  }, []);

  /**
   * Real Supabase Google OAuth
   */
  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured) {
      return {
        error: 'Google Sign-In is not configured on this installation. You can use all tools freely as a guest.'
      };
    }

    const redirectUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl
      }
    });

    if (error) {
      return { error: error.message };
    }

    return {};
  }, []);

  const signIn = signInWithOtp;
  const signUp = signInWithOtp;

  /**
   * Visibly labelled guest mode (no fake identity, cannot override real session)
   */
  const signInWithDemo = useCallback(() => {
    // If a real user session is active, do not override
    if (user && !isGuest) return;

    setUser({
      id: 'guest',
      email: '',
      displayName: 'Guest',
      themePreference: 'light',
      createdAt: new Date().toISOString()
    });
    setIsGuest(true);
  }, [user, isGuest]);

  const signOut = useCallback(async () => {
    setUser(null);
    setIsGuest(true);
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch {}
    }
  }, []);

  /**
   * Privacy-Safe Usage Tracking
   * - Local-first: updates single store (banao_usage_v1)
   * - Authenticated users sync via supabase.rpc('increment_tool_usage', ...)
   * - Anonymous/guest users stay 100% local (zero network calls)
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
          {
            toolId,
            categoryId: categoryId || 'general',
            usageCount: 1,
            lastUsedAt: nowIso
          }
        ];
      }

      saveLocalUsage(next);
      return next;
    });

    // Authenticated users sync atomic counter to Supabase backend
    if (user && !isGuest && isSupabaseConfigured) {
      try {
        await supabase.rpc('increment_tool_usage', {
          p_tool_id: toolId,
          p_category_id: categoryId || 'general',
          p_delta: 1
        });
      } catch {
        // Sync gracefully degrades when offline; local counter is preserved
      }
    }
  }, [user, isGuest]);

  return (
    <AuthContext.Provider value={{
      user,
      isGuest,
      loading,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signInWithOtp,
      signInWithGoogle,
      signInWithDemo,
      signOut,
      usageMetrics,
      recordToolUsage
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
