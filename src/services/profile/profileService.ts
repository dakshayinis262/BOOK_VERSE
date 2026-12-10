import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { ServiceResult, UserProfile } from '@/types';

export const profileService = {
  async updateProfile(
    userId: string,
    updates: Partial<
      Pick<
        UserProfile,
        | 'full_name'
        | 'avatar_url'
        | 'college'
        | 'department'
        | 'academic_year'
        | 'preferred_subjects'
        | 'reading_interests'
        | 'favorite_categories'
        | 'reading_goals'
      >
    >
  ): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured || !supabase) {
      const profiles = demoStore.getProfiles();
      const idx = profiles.findIndex((p) => p.id === userId);
      if (idx === -1) return { data: null, error: 'Profile not found.', isDemo: true };
      const updated: UserProfile = {
        ...profiles[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      profiles[idx] = updated;
      demoStore.setProfiles(profiles);
      return { data: updated, error: null, isDemo: true };
    }

    // Never allow updating role from client profile edit
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as UserProfile, error: null, isDemo: false };
  },
};
