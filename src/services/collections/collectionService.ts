import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { BookCollection, ServiceResult } from '@/types';

export const collectionService = {
  async listCollections(): Promise<ServiceResult<BookCollection[]>> {
    if (!isSupabaseConfigured || !supabase) {
      return { data: demoStore.getCollections(), error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('collections')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as BookCollection[]) ?? [], error: null, isDemo: false };
  },

  async createCollection(
    payload: Omit<BookCollection, 'id' | 'created_at'>
  ): Promise<ServiceResult<BookCollection>> {
    if (!isSupabaseConfigured || !supabase) {
      const cols = demoStore.getCollections();
      const created: BookCollection = {
        ...payload,
        id: `col-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      demoStore.setCollections([created, ...cols]);
      return { data: created, error: null, isDemo: true };
    }

    const { data, error } = await supabase.from('collections').insert(payload).select().single();
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BookCollection, error: null, isDemo: false };
  },

  async deleteCollection(collectionId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      demoStore.setCollections(demoStore.getCollections().filter((c) => c.id !== collectionId));
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase.from('collections').delete().eq('id', collectionId);
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  getSavedIds(userId: string): string[] {
    return demoStore.getSavedCollections(userId);
  },

  toggleSaveCollection(userId: string, collectionId: string): string[] {
    return demoStore.toggleSavedCollection(userId, collectionId);
  },
};
