import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { Book, ServiceResult } from '@/types';

export interface BookFilters {
  search?: string;
  category?: string;
  availability?: 'all' | 'available' | 'unavailable';
  difficulty?: 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
  minRating?: number;
  sortBy?: 'rating' | 'newest' | 'title' | 'popular' | 'trending';
}

export const bookService = {
  async listBooks(filters: BookFilters = {}): Promise<ServiceResult<Book[]>> {
    let books: Book[] = [];
    let isDemo = false;

    if (!isSupabaseConfigured || !supabase) {
      books = [...demoStore.getBooks()];
      isDemo = true;
    } else {
      const { data, error } = await supabase.from('books').select('*');
      if (error) return { data: null, error: error.message, isDemo: false };
      books = ((data as Book[]) ?? []).map((b) => ({
        ...b,
        subjects: Array.isArray(b.subjects) ? b.subjects : [],
        average_rating: Number(b.average_rating ?? 0),
        total_reviews: Number(b.total_reviews ?? 0),
      }));
    }

    const q = filters.search?.trim().toLowerCase();
    if (q) {
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          (b.isbn && b.isbn.toLowerCase().includes(q)) ||
          b.subjects.some((s) => s.toLowerCase().includes(q))
      );
    }

    if (filters.category && filters.category !== 'All') {
      books = books.filter((b) => b.category === filters.category);
    }

    if (filters.difficulty && filters.difficulty !== 'All') {
      books = books.filter((b) => b.difficulty === filters.difficulty);
    }

    if (filters.availability === 'available') {
      books = books.filter((b) => b.available_copies > 0);
    } else if (filters.availability === 'unavailable') {
      books = books.filter((b) => b.available_copies === 0);
    }

    if (filters.minRating && filters.minRating > 0) {
      books = books.filter((b) => b.average_rating >= filters.minRating!);
    }

    switch (filters.sortBy) {
      case 'rating':
        books.sort((a, b) => b.average_rating - a.average_rating);
        break;
      case 'newest':
        books.sort((a, b) => b.published_year - a.published_year);
        break;
      case 'title':
        books.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'trending':
        books.sort(
          (a, b) =>
            b.average_rating * Math.log1p(b.total_reviews) -
            a.average_rating * Math.log1p(a.total_reviews)
        );
        break;
      case 'popular':
      default:
        books.sort((a, b) => b.total_reviews - a.total_reviews);
        break;
    }

    return { data: books, error: null, isDemo };
  },

  async getBookById(id: string): Promise<ServiceResult<Book>> {
    if (!isSupabaseConfigured || !supabase) {
      const book = demoStore.getBooks().find((b) => b.id === id) ?? null;
      if (book) demoStore.addRecentlyViewed(book.id);
      return {
        data: book,
        error: book ? null : 'Book not found.',
        isDemo: true,
      };
    }

    const { data, error } = await supabase.from('books').select('*').eq('id', id).single();
    if (error) return { data: null, error: error.message, isDemo: false };
    const b = data as Book;
    return {
      data: {
        ...b,
        subjects: Array.isArray(b.subjects) ? b.subjects : [],
        average_rating: Number(b.average_rating ?? 0),
        total_reviews: Number(b.total_reviews ?? 0),
      },
      error: null,
      isDemo: false,
    };
  },

  async getSimilarBooks(book: Book, limit = 4): Promise<ServiceResult<Book[]>> {
    const res = await this.listBooks({});
    if (res.error || !res.data) return { data: [], error: res.error, isDemo: res.isDemo };

    const similar = res.data
      .filter((b) => b.id !== book.id)
      .map((b) => {
        let score = b.category === book.category ? 3 : 0;
        const overlap = b.subjects.filter((s) => book.subjects.includes(s)).length;
        score += overlap * 2;
        return { book: b, score };
      })
      .sort((a, b) => b.score - a.score || b.book.average_rating - a.book.average_rating)
      .slice(0, limit)
      .map((entry) => entry.book);

    return { data: similar, error: null, isDemo: res.isDemo };
  },
};
