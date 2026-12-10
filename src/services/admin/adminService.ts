import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { Book, BorrowRecord, ServiceResult, UserProfile } from '@/types';

export const adminService = {
  async listAllBorrowings(): Promise<ServiceResult<BorrowRecord[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const profiles = demoStore.getProfiles();
      const records = demoStore
        .getBorrows()
        .map((b) => ({
          ...b,
          book: books.find((bk) => bk.id === b.book_id),
          student: profiles.find((p) => p.id === b.user_id),
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: records, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('borrowings')
      .select('*, book:books(*), student:profiles(id, full_name, email, department, academic_year)')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as BorrowRecord[]) ?? [], error: null, isDemo: false };
  },

  async listStudents(): Promise<ServiceResult<UserProfile[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const students = demoStore.getProfiles().filter((p) => p.role === 'student');
      return { data: students, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, college, department, academic_year, preferred_subjects, reading_interests, favorite_categories, created_at')
      .eq('role', 'student')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as UserProfile[]) ?? [], error: null, isDemo: false };
  },

  async createBook(
    payload: Omit<Book, 'id' | 'average_rating' | 'total_reviews' | 'created_at'>
  ): Promise<ServiceResult<Book>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const newBook: Book = {
        ...payload,
        id: `book-${Date.now()}`,
        average_rating: 0,
        total_reviews: 0,
        created_at: new Date().toISOString(),
      };
      demoStore.setBooks([newBook, ...books]);
      return { data: newBook, error: null, isDemo: true };
    }

    const { data, error } = await supabase.from('books').insert(payload).select().single();
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as Book, error: null, isDemo: false };
  },

  async updateBook(bookId: string, updates: Partial<Book>): Promise<ServiceResult<Book>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const idx = books.findIndex((b) => b.id === bookId);
      if (idx === -1) return { data: null, error: 'Book not found.', isDemo: true };
      books[idx] = { ...books[idx], ...updates };
      demoStore.setBooks(books);
      return { data: books[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase.from('books').update(updates).eq('id', bookId).select().single();
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as Book, error: null, isDemo: false };
  },

  async deleteBook(bookId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks().filter((b) => b.id !== bookId);
      demoStore.setBooks(books);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase.from('books').delete().eq('id', bookId);
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async approveBorrow(borrowId: string): Promise<ServiceResult<BorrowRecord>> {
    if (!isSupabaseConfigured || !supabase) {
      const borrows = demoStore.getBorrows();
      const idx = borrows.findIndex((b) => b.id === borrowId);
      if (idx === -1) return { data: null, error: 'Record not found.', isDemo: true };
      borrows[idx] = { ...borrows[idx], status: 'active' };
      demoStore.setBorrows(borrows);
      return { data: borrows[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('approve_borrow_request', { p_borrowing_id: borrowId });
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BorrowRecord, error: null, isDemo: false };
  },

  async rejectBorrow(borrowId: string): Promise<ServiceResult<BorrowRecord>> {
    if (!isSupabaseConfigured || !supabase) {
      const borrows = demoStore.getBorrows();
      const idx = borrows.findIndex((b) => b.id === borrowId);
      if (idx === -1) return { data: null, error: 'Record not found.', isDemo: true };
      borrows[idx] = { ...borrows[idx], status: 'rejected' };
      demoStore.setBorrows(borrows);
      return { data: borrows[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('reject_borrow_request', { p_borrowing_id: borrowId });
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BorrowRecord, error: null, isDemo: false };
  },

  async processReturn(borrowId: string): Promise<ServiceResult<BorrowRecord>> {
    if (!isSupabaseConfigured || !supabase) {
      const borrows = demoStore.getBorrows();
      const idx = borrows.findIndex((b) => b.id === borrowId);
      if (idx === -1) return { data: null, error: 'Record not found.', isDemo: true };

      const record = borrows[idx];
      if (record.status === 'returned') {
        return { data: record, error: null, isDemo: true };
      }

      borrows[idx] = {
        ...record,
        status: 'returned',
        return_date: new Date().toISOString(),
      };
      demoStore.setBorrows(borrows);

      // Restore book stock atomically
      const books = demoStore.getBooks();
      const bIdx = books.findIndex((b) => b.id === record.book_id);
      if (bIdx >= 0) {
        books[bIdx] = {
          ...books[bIdx],
          available_copies: Math.min(books[bIdx].total_copies, books[bIdx].available_copies + 1),
        };
        demoStore.setBooks(books);
      }

      return { data: borrows[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('process_book_return', { p_borrowing_id: borrowId });
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BorrowRecord, error: null, isDemo: false };
  },

  async uploadCover(file: File): Promise<ServiceResult<string>> {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      return { data: null, error: 'Only JPEG, PNG, or WebP images are allowed.', isDemo: !isSupabaseConfigured };
    }
    if (file.size > 2 * 1024 * 1024) {
      return { data: null, error: 'Cover image must be 2 MB or smaller.', isDemo: !isSupabaseConfigured };
    }

    if (!isSupabaseConfigured || !supabase) {
      const objectUrl = URL.createObjectURL(file);
      return { data: objectUrl, error: null, isDemo: true };
    }

    const ext = file.name.split('.').pop() || 'jpg';
    const filePath = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('book-covers').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) return { data: null, error: error.message, isDemo: false };

    const { data } = supabase.storage.from('book-covers').getPublicUrl(filePath);
    return { data: data.publicUrl, error: null, isDemo: false };
  },
};
