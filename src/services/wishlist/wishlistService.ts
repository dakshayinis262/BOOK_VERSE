import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { ServiceResult, WishlistItem } from '@/types';

export const wishlistService = {
  async getMyWishlist(userId: string): Promise<ServiceResult<WishlistItem[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const items = demoStore
        .getWishlist()
        .filter((w) => w.user_id === userId)
        .map((w) => ({
          ...w,
          book: books.find((b) => b.id === w.book_id),
        }))
        .filter((w) => Boolean(w.book));
      return { data: items, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('wishlists')
      .select('*, book:books(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as WishlistItem[]) ?? [], error: null, isDemo: false };
  },

  async addToWishlist(
    userId: string,
    bookId: string,
    priority: 'High' | 'Medium' | 'Low' = 'Medium',
    customTag?: string
  ): Promise<ServiceResult<WishlistItem>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore.getWishlist();
      const existing = list.find((w) => w.user_id === userId && w.book_id === bookId);
      if (existing) return { data: existing, error: null, isDemo: true };
      const item: WishlistItem = {
        id: `wish-${Date.now()}`,
        user_id: userId,
        book_id: bookId,
        priority,
        custom_tag: customTag,
        created_at: new Date().toISOString(),
      };
      demoStore.setWishlist([item, ...list]);
      return { data: item, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('wishlists')
      .upsert({ user_id: userId, book_id: bookId, priority, custom_tag: customTag }, { onConflict: 'user_id,book_id' })
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as WishlistItem, error: null, isDemo: false };
  },

  async updateWishlistMeta(
    userId: string,
    bookId: string,
    updates: {
      priority?: 'High' | 'Medium' | 'Low';
      custom_tag?: string;
      shelf?: 'To Read' | 'Coursework' | 'Reference' | 'Favorites';
      is_favorite?: boolean;
      note?: string;
    }
  ): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore.getWishlist().map((w) =>
        w.user_id === userId && w.book_id === bookId ? { ...w, ...updates } : w
      );
      demoStore.setWishlist(list);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase
      .from('wishlists')
      .update(updates)
      .eq('user_id', userId)
      .eq('book_id', bookId);

    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async removeFromWishlist(userId: string, bookId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore.getWishlist().filter((w) => !(w.user_id === userId && w.book_id === bookId));
      demoStore.setWishlist(list);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('book_id', bookId);

    return { data: null, error: error?.message ?? null, isDemo: false };
  },
};
