import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import { normalizeBook } from '@/services/books/bookService';
import type { BorrowRecord, ServiceResult } from '@/types';

const MAX_ACTIVE_BORROWS = 5;
const MAX_RENEWALS = 2;

export const borrowingService = {
  async getMyBorrowings(userId: string): Promise<ServiceResult<BorrowRecord[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const records = demoStore
        .getBorrows()
        .filter((b) => b.user_id === userId)
        .map((b) => ({
          ...b,
          book: books.find((bk) => bk.id === b.book_id),
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: records, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('borrowings')
      .select('*, book:books(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    const normalized = ((data as BorrowRecord[]) ?? []).map((rec) => ({
      ...rec,
      book: rec.book ? normalizeBook(rec.book as unknown as Record<string, unknown>) : undefined,
    }));
    return { data: normalized, error: null, isDemo: false };
  },

  async requestBorrow(userId: string, bookId: string): Promise<ServiceResult<BorrowRecord>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const bookIdx = books.findIndex((b) => b.id === bookId);
      if (bookIdx === -1) return { data: null, error: 'Book not found.', isDemo: true };
      if (books[bookIdx].available_copies <= 0) {
        return { data: null, error: 'No copies currently available. You can reserve this book instead.', isDemo: true };
      }

      const borrows = demoStore.getBorrows();
      const userActiveCount = borrows.filter(
        (b) =>
          b.user_id === userId &&
          (b.status === 'active' || b.status === 'pending' || b.status === 'overdue' || b.status === 'return_requested')
      ).length;

      if (userActiveCount >= MAX_ACTIVE_BORROWS) {
        return {
          data: null,
          error: `Borrowing limit reached (${MAX_ACTIVE_BORROWS} active/pending books maximum).`,
          isDemo: true,
        };
      }

      const duplicate = borrows.find(
        (b) =>
          b.user_id === userId &&
          b.book_id === bookId &&
          (b.status === 'active' || b.status === 'pending' || b.status === 'overdue' || b.status === 'return_requested')
      );
      if (duplicate) {
        return { data: null, error: 'You already have an active or pending borrowing for this book.', isDemo: true };
      }

      const now = new Date();
      const due = new Date(now.getTime() + 14 * 86400000);
      const record: BorrowRecord = {
        id: `borrow-${Date.now()}`,
        user_id: userId,
        book_id: bookId,
        status: 'active',
        borrow_date: now.toISOString(),
        due_date: due.toISOString(),
        renewed_count: 0,
        created_at: now.toISOString(),
        book: books[bookIdx],
      };

      books[bookIdx] = {
        ...books[bookIdx],
        available_copies: books[bookIdx].available_copies - 1,
      };
      demoStore.setBooks(books);
      demoStore.setBorrows([record, ...borrows]);
      return { data: record, error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('borrow_book', {
      p_book_id: bookId,
    });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BorrowRecord, error: null, isDemo: false };
  },

  async requestReturn(borrowId: string, userId: string): Promise<ServiceResult<BorrowRecord>> {
    if (!isSupabaseConfigured || !supabase) {
      const borrows = demoStore.getBorrows();
      const idx = borrows.findIndex((b) => b.id === borrowId && b.user_id === userId);
      if (idx === -1) return { data: null, error: 'Borrowing record not found.', isDemo: true };
      borrows[idx] = { ...borrows[idx], status: 'return_requested' };
      demoStore.setBorrows(borrows);
      return { data: borrows[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('request_return_book', {
      p_borrowing_id: borrowId,
    });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BorrowRecord, error: null, isDemo: false };
  },

  async renewBorrowing(borrowId: string, userId: string): Promise<ServiceResult<BorrowRecord>> {
    if (!isSupabaseConfigured || !supabase) {
      const borrows = demoStore.getBorrows();
      const idx = borrows.findIndex((b) => b.id === borrowId && b.user_id === userId);
      if (idx === -1) return { data: null, error: 'Borrowing record not found.', isDemo: true };
      const current = borrows[idx];
      if (current.status !== 'active') {
        return { data: null, error: 'Only active borrowings can be renewed.', isDemo: true };
      }
      const count = current.renewed_count ?? 0;
      if (count >= MAX_RENEWALS) {
        return { data: null, error: `Maximum renewals (${MAX_RENEWALS}) reached for this loan.`, isDemo: true };
      }
      const nextDue = new Date(new Date(current.due_date).getTime() + 7 * 86400000).toISOString();
      borrows[idx] = { ...current, due_date: nextDue, renewed_count: count + 1 };
      demoStore.setBorrows(borrows);
      return { data: borrows[idx], error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('renew_borrowing', {
      p_borrowing_id: borrowId,
    });
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as BorrowRecord, error: null, isDemo: false };
  },
};
