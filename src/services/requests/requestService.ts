import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { BookRequestStatus, BookResourceRequest, ServiceResult } from '@/types';

export const requestService = {
  async listMyRequests(userId: string): Promise<ServiceResult<BookResourceRequest[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore
        .getBookRequests()
        .filter((r) => r.user_id === userId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: list, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('book_requests')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as BookResourceRequest[]) ?? [], error: null, isDemo: false };
  },

  async listAllRequests(): Promise<ServiceResult<BookResourceRequest[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const profiles = demoStore.getProfiles();
      const list = demoStore
        .getBookRequests()
        .map((r) => ({
          ...r,
          student_name: r.student_name || profiles.find((p) => p.id === r.user_id)?.full_name || 'Student',
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: list, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('book_requests')
      .select('*, profile:profiles(full_name)')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    const mapped = (data ?? []).map((r: Record<string, unknown>) => ({
      ...(r as unknown as BookResourceRequest),
      student_name: (r.profile as { full_name?: string } | null)?.full_name ?? 'Student',
    }));
    return { data: mapped, error: null, isDemo: false };
  },

  async submitRequest(
    userId: string,
    studentName: string,
    title: string,
    author: string,
    reason: string,
    isbn?: string
  ): Promise<ServiceResult<BookResourceRequest>> {
    if (!isSupabaseConfigured || !supabase) {
      const created: BookResourceRequest = {
        id: `req-${Date.now()}`,
        user_id: userId,
        student_name: studentName,
        title: title.trim(),
        author: author.trim(),
        isbn: isbn?.trim() || undefined,
        reason: reason.trim(),
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      demoStore.setBookRequests([created, ...demoStore.getBookRequests()]);
      return { data: created, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('book_requests')
      .insert({
        user_id: userId,
        title: title.trim(),
        author: author.trim(),
        isbn: isbn?.trim() || null,
        reason: reason.trim(),
        status: 'pending',
      })
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BookResourceRequest, error: null, isDemo: false };
  },

  async updateStatus(
    requestId: string,
    status: BookRequestStatus,
    adminNote?: string
  ): Promise<ServiceResult<BookResourceRequest>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore.getBookRequests();
      const idx = list.findIndex((r) => r.id === requestId);
      if (idx === -1) return { data: null, error: 'Request not found.', isDemo: true };
      list[idx] = { ...list[idx], status, admin_note: adminNote ?? list[idx].admin_note };
      demoStore.setBookRequests(list);
      return { data: list[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('book_requests')
      .update({ status, admin_note: adminNote })
      .eq('id', requestId)
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BookResourceRequest, error: null, isDemo: false };
  },
};
