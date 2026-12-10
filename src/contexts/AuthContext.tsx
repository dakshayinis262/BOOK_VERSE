import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '@/services/auth/authService';
import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import type { UserProfile } from '@/types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemo: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  signInDemo: (role: 'student' | 'admin') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemo = !isSupabaseConfigured;

  const refreshProfile = useCallback(async () => {
    const res = await authService.getCurrentProfile();
    setUser(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshProfile();

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(() => {
        void refreshProfile();
      });
      return () => subscription.unsubscribe();
    }
    return undefined;
  }, [refreshProfile]);

  const signIn = async (email: string, password: string) => {
    const res = await authService.signIn(email, password);
    if (res.data) setUser(res.data);
    return { error: res.error };
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    const res = await authService.signUp(fullName, email, password);
    if (res.data) setUser(res.data);
    return { error: res.error };
  };

  const signOut = async () => {
    await authService.signOut();
    setUser(null);
  };

  const signInDemo = async (role: 'student' | 'admin') => {
    const res = await authService.signInDemoAs(role);
    if (res.data) setUser(res.data);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, isDemo, refreshProfile, signIn, signUp, signOut, signInDemo }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
