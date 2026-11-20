'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { telemetryQueue } from '@/lib/telemetry-queue';
import { UserProfile, FeatureUsageMetric } from '@banao/shared-types';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string) => Promise<{ error?: string }>;
  signUp: (email: string, displayName?: string) => Promise<{ error?: string }>;
  signInWithDemo: () => void;
  signOut: () => Promise<void>;
  usageMetrics: FeatureUsageMetric[];
  recordToolUsage: (toolId: string, categoryId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => ({}),
  signUp: async () => ({}),
  signInWithDemo: () => {},
  signOut: async () => {},
  usageMetrics: [],
  recordToolUsage: async () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [usageMetrics, setUsageMetrics] = useState<FeatureUsageMetric[]>([]);

  useEffect(() => {
    // Check local storage for persistent guest/demo session or existing Supabase session
    const storedGuest = localStorage.getItem('banao_user_session');
    const storedMetrics = localStorage.getItem('banao_usage_metrics');

    if (storedMetrics) {
      try {
        setUsageMetrics(JSON.parse(storedMetrics));
      } catch (e) {
        console.error('Failed to parse cached metrics', e);
      }
    }

    if (storedGuest) {
      try {
        setUser(JSON.parse(storedGuest));
        setLoading(false);
        return;
      } catch (e) {
        localStorage.removeItem('banao_user_session');
      }
    }

    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            displayName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User',
            themePreference: 'light',
            createdAt: session.user.created_at
          });
        }
        setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            displayName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User',
            themePreference: 'light',
            createdAt: session.user.created_at
          });
        } else if (!localStorage.getItem('banao_user_session')) {
          setUser(null);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      setLoading(false);
    }
  }, []);

  const signIn = async (email: string) => {
    if (!isSupabaseConfigured) {
      // Mock sign in for instant testability
      const mockUser: UserProfile = {
        id: 'user_' + Math.random().toString(36).substring(2, 9),
        email,
        displayName: email.split('@')[0],
        themePreference: 'light',
        createdAt: new Date().toISOString()
      };
      setUser(mockUser);
      localStorage.setItem('banao_user_session', JSON.stringify(mockUser));
      return {};
    }

    const { error } = await supabase.auth.signInWithOtp({ email });
    return { error: error?.message };
  };

  const signUp = async (email: string, displayName?: string) => {
    return signIn(email);
  };

  const signInWithDemo = () => {
    const demoUser: UserProfile = {
      id: 'demo-user-564',
      email: 'builder@banaobuzz.dev',
      displayName: 'Verified Architect',
      themePreference: 'light',
      createdAt: new Date().toISOString()
    };
    setUser(demoUser);
    localStorage.setItem('banao_user_session', JSON.stringify(demoUser));
  };

  const signOut = async () => {
    localStorage.removeItem('banao_user_session');
    setUser(null);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
  };

  const recordToolUsage = async (toolId: string, categoryId: string) => {
    setUsageMetrics(prev => {
      const existing = prev.find(m => m.toolId === toolId);
      let updated: FeatureUsageMetric[];
      if (existing) {
        updated = prev.map(m => m.toolId === toolId 
          ? { ...m, usageCount: m.usageCount + 1, lastUsedAt: new Date().toISOString() } 
          : m
        );
      } else {
        updated = [...prev, {
          toolId,
          categoryId,
          usageCount: 1,
          lastUsedAt: new Date().toISOString()
        }];
      }
      localStorage.setItem('banao_usage_metrics', JSON.stringify(updated));
      return updated;
    });

    telemetryQueue.recordUsage(toolId, 1);

    // If user logged in and Supabase configured, sync usage counter to backend
    if (user && isSupabaseConfigured) {
      try {
        await supabase.rpc('increment_tool_usage', {
          p_tool_id: toolId,
          p_category_id: categoryId
        });
      } catch {
        // Preserved in local storage; sync gracefully degrades when offline
      }
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signUp,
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
