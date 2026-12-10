import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { Book, BookCategory, ServiceResult } from '@/types';

export interface BookFilters {
  search?: string;
  category?: string;
  availability?: 'all' | 'available' | 'unavailable';
  difficulty?: 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
  minRating?: number;
  sortBy?: 'rating' | 'newest' | 'title' | 'popular' | 'trending';
}

export function normalizeBook(raw: Record<string, unknown>): Book {
  const subjects: string[] = Array.isArray(raw.subjects)
    ? raw.subjects.map(String)
    : typeof raw.subject === 'string' && raw.subject.trim()
    ? raw.subject
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const hasNumericAvail = typeof raw.available_copies === 'number' && !Number.isNaN(raw.available_copies);
  const availableCopies = hasNumericAvail
    ? (raw.available_copies as number)
    : typeof raw.availability === 'boolean'
    ? raw.availability
      ? 1
      : 0
    : 0;

  const hasNumericTotal = typeof raw.total_copies === 'number' && !Number.isNaN(raw.total_copies);
  const totalCopies = hasNumericTotal ? (raw.total_copies as number) : Math.max(1, availableCopies);

  const avgRaw = Number(raw.average_rating ?? raw.rating ?? 0);
  const revRaw = Number(raw.total_reviews ?? 0);
  const yearRaw = Number(raw.published_year ?? raw.publication_year ?? 2024);

  const difficultyRaw = raw.difficulty ?? raw.reading_level;
  const difficulty =
    difficultyRaw === 'Beginner' || difficultyRaw === 'Intermediate' || difficultyRaw === 'Advanced'
      ? difficultyRaw
      : undefined;

  return {
    id: String(raw.id),
    title: String(raw.title ?? 'Untitled'),
    author: String(raw.author ?? 'Unknown Author'),
    category: (raw.category as BookCategory) || 'Computer Science',
    subjects,
    description: String(raw.description ?? ''),
    isbn: raw.isbn ? String(raw.isbn) : undefined,
    published_year: Number.isFinite(yearRaw) ? yearRaw : 2024,
    cover_url: String(raw.cover_url ?? raw.cover_image ?? ''),
    total_copies: totalCopies,
    available_copies: availableCopies,
    average_rating: Number.isFinite(avgRaw) ? avgRaw : 0,
    total_reviews: Number.isFinite(revRaw) ? revRaw : 0,
    difficulty,
    created_at: String(raw.created_at ?? new Date().toISOString()),
  };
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
      books = ((data as Record<string, unknown>[]) ?? []).map(normalizeBook);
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
        books.sort((a, b) => b.total_reviews - a.total_reviews || b.average_rating - a.average_rating);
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
    return {
      data: normalizeBook(data as Record<string, unknown>),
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
