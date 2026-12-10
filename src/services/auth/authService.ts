import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { ServiceResult, UserProfile } from '@/types';

function normalizeProfile(
  raw: Record<string, unknown>,
  authUser: { id: string; email?: string; user_metadata?: Record<string, unknown> }
): UserProfile {
  return {
    id: String(raw.id ?? authUser.id),
    email: String(raw.email || authUser.email || ''),
    full_name: String(
      raw.full_name ||
        raw.name ||
        authUser.user_metadata?.full_name ||
        authUser.email?.split('@')[0] ||
        'Student'
    ),
    role: raw.role === 'admin' ? 'admin' : 'student',
    avatar_url: raw.avatar_url ? String(raw.avatar_url) : undefined,
    college: raw.college ? String(raw.college) : undefined,
    department: raw.department ? String(raw.department) : undefined,
    academic_year: raw.academic_year ? String(raw.academic_year) : undefined,
    preferred_subjects: Array.isArray(raw.preferred_subjects) ? raw.preferred_subjects.map(String) : [],
    reading_interests: Array.isArray(raw.reading_interests) ? raw.reading_interests.map(String) : [],
    favorite_categories: Array.isArray(raw.favorite_categories) ? raw.favorite_categories.map(String) : [],
    reading_goals: raw.reading_goals ? String(raw.reading_goals) : undefined,
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: raw.updated_at ? String(raw.updated_at) : undefined,
  };
}

export const authService = {
  async getCurrentProfile(): Promise<ServiceResult<UserProfile | null>> {
    if (!isSupabaseConfigured || !supabase) {
      const id = demoStore.getSessionUserId();
      if (!id) return { data: null, error: null, isDemo: true };
      const profile = demoStore.getProfiles().find((p) => p.id === id) ?? null;
      return { data: profile, error: null, isDemo: true };
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) return { data: null, error: sessionError.message, isDemo: false };
    if (!session?.user) return { data: null, error: null, isDemo: false };

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();

    if (error) {
      return { data: null, error: error.message, isDemo: false };
    }
    if (!data) {
      const { data: created, error: createErr } = await supabase
        .from('profiles')
        .insert({
          id: session.user.id,
          email: session.user.email ?? '',
          full_name: (session.user.user_metadata?.full_name as string | undefined) || 'Student',
          role: 'student',
        })
        .select()
        .single();
      if (createErr) return { data: null, error: createErr.message, isDemo: false };
      return { data: normalizeProfile(created as Record<string, unknown>, session.user), error: null, isDemo: false };
    }
    return { data: normalizeProfile(data as Record<string, unknown>, session.user), error: null, isDemo: false };
  },

  async signIn(email: string, password: string): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured || !supabase) {
      const normalized = email.trim().toLowerCase();
      const profile = demoStore.getProfiles().find((p) => p.email.toLowerCase() === normalized);
      if (!profile) {
        return {
          data: null,
          error: 'Demo account not found. Use alex.chen@university.edu or librarian@bookverse.edu, or create a new account.',
          isDemo: true,
        };
      }
      if (password.length < 6) {
        return { data: null, error: 'Password must be at least 6 characters.', isDemo: true };
      }
      demoStore.setSessionUserId(profile.id);
      return { data: profile, error: null, isDemo: true };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { data: null, error: error?.message ?? 'Unable to sign in.', isDemo: false };
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      return {
        data: null,
        error: profileError.message,
        isDemo: false,
      };
    }

    if (!profile) {
      const { data: created, error: createErr } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          email: data.user.email ?? email.trim(),
          full_name: (data.user.user_metadata?.full_name as string | undefined) || 'Student',
          role: 'student',
        })
        .select()
        .single();

      if (createErr || !created) {
        return {
          data: null,
          error: createErr?.message ?? 'Authenticated, but user profile could not be created.',
          isDemo: false,
        };
      }
      return { data: normalizeProfile(created as Record<string, unknown>, data.user), error: null, isDemo: false };
    }

    return { data: normalizeProfile(profile as Record<string, unknown>, data.user), error: null, isDemo: false };
  },

  async signUp(fullName: string, email: string, password: string): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured || !supabase) {
      const profiles = demoStore.getProfiles();
      if (profiles.some((p) => p.email.toLowerCase() === email.trim().toLowerCase())) {
        return { data: null, error: 'An account with this email already exists.', isDemo: true };
      }
      const newProfile: UserProfile = {
        id: `demo-student-${Date.now()}`,
        email: email.trim().toLowerCase(),
        full_name: fullName.trim(),
        role: 'student', // Always student by default; never allow self-assigning admin
        preferred_subjects: [],
        reading_interests: [],
        favorite_categories: [],
        created_at: new Date().toISOString(),
      };
      demoStore.setProfiles([...profiles, newProfile]);
      demoStore.setSessionUserId(newProfile.id);
      return { data: newProfile, error: null, isDemo: true };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          role: 'student', // Server trigger/RLS enforces student role
        },
      },
    });

    if (error) return { data: null, error: error.message, isDemo: false };
    if (!data.user) return { data: null, error: 'Registration failed.', isDemo: false };

    // If email confirmation is disabled, session exists and profile can be fetched/ensured
    if (data.session) {
      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();
      if (profileErr) return { data: null, error: profileErr.message, isDemo: false };
      if (profile) return { data: profile as UserProfile, error: null, isDemo: false };

      const { data: created, error: createErr } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          email: email.trim(),
          full_name: fullName.trim(),
          role: 'student',
        })
        .select()
        .single();
      if (createErr) return { data: null, error: createErr.message, isDemo: false };
      if (created) return { data: created as UserProfile, error: null, isDemo: false };
    }

    return {
      data: {
        id: data.user.id,
        email: email.trim(),
        full_name: fullName.trim(),
        role: 'student',
        preferred_subjects: [],
        reading_interests: [],
        favorite_categories: [],
        created_at: new Date().toISOString(),
      },
      error: null,
      isDemo: false,
    };
  },

  async signOut(): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      demoStore.setSessionUserId(null);
      return { data: null, error: null, isDemo: true };
    }
    const { error } = await supabase.auth.signOut();
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async resetPasswordForEmail(email: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      return { data: null, error: null, isDemo: true };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async updatePassword(newPassword: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      return { data: null, error: null, isDemo: true };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async signInDemoAs(role: 'student' | 'admin'): Promise<ServiceResult<UserProfile>> {
    const targetId = role === 'admin' ? 'demo-admin-1' : 'demo-student-1';
    const profile = demoStore.getProfiles().find((p) => p.id === targetId) ?? null;
    if (!profile) return { data: null, error: 'Demo profile missing.', isDemo: true };
    demoStore.setSessionUserId(profile.id);
    return { data: profile, error: null, isDemo: true };
  },
};
