import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { BookReservation, ServiceResult } from '@/types';

export const reservationService = {
  async getMyReservations(userId: string): Promise<ServiceResult<BookReservation[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const list = demoStore
        .getReservations()
        .filter((r) => r.user_id === userId)
        .map((r) => ({ ...r, book: books.find((b) => b.id === r.book_id) }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: list, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('reservations')
      .select('*, book:books(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as BookReservation[]) ?? [], error: null, isDemo: false };
  },

  async listAllReservations(): Promise<ServiceResult<BookReservation[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const profiles = demoStore.getProfiles();
      const list = demoStore
        .getReservations()
        .map((r) => ({
          ...r,
          book: books.find((b) => b.id === r.book_id),
          student: profiles.find((p) => p.id === r.user_id),
        }))
        .sort((a, b) => a.queue_position - b.queue_position);
      return { data: list, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('reservations')
      .select('*, book:books(*), student:profiles(id, full_name, email)')
      .order('created_at', { ascending: true });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as BookReservation[]) ?? [], error: null, isDemo: false };
  },

  async reserveBook(userId: string, bookId: string): Promise<ServiceResult<BookReservation>> {
    if (!isSupabaseConfigured || !supabase) {
      const reservations = demoStore.getReservations();
      const existing = reservations.find(
        (r) => r.user_id === userId && r.book_id === bookId && (r.status === 'waiting' || r.status === 'available')
      );
      if (existing) {
        return { data: null, error: 'You already have an active reservation for this book.', isDemo: true };
      }

      const activeQueueCount = reservations.filter(
        (r) => r.book_id === bookId && r.status === 'waiting'
      ).length;

      const created: BookReservation = {
        id: `res-${Date.now()}`,
        user_id: userId,
        book_id: bookId,
        status: 'waiting',
        queue_position: activeQueueCount + 1,
        expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
        created_at: new Date().toISOString(),
      };
      demoStore.setReservations([created, ...reservations]);
      return { data: created, error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('reserve_book', { p_book_id: bookId });
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BookReservation, error: null, isDemo: false };
  },

  async cancelReservation(reservationId: string, userId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const reservations = demoStore.getReservations().map((r) =>
        r.id === reservationId && r.user_id === userId ? { ...r, status: 'cancelled' as const } : r
      );
      demoStore.setReservations(reservations);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase
      .from('reservations')
      .update({ status: 'cancelled' })
      .eq('id', reservationId)
      .eq('user_id', userId);

    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async updateReservationStatus(
    reservationId: string,
    status: BookReservation['status']
  ): Promise<ServiceResult<BookReservation>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore.getReservations();
      const idx = list.findIndex((r) => r.id === reservationId);
      if (idx === -1) return { data: null, error: 'Reservation not found.', isDemo: true };
      list[idx] = { ...list[idx], status };
      demoStore.setReservations(list);
      return { data: list[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', reservationId)
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BookReservation, error: null, isDemo: false };
  },
};
