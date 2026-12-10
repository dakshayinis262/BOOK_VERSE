import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { BookReview, ServiceResult } from '@/types';

export const reviewService = {
  async getBookReviews(
    bookId: string,
    sortBy: 'newest' | 'helpful' | 'highest' = 'newest'
  ): Promise<ServiceResult<BookReview[]>> {
    let reviews: BookReview[] = [];
    let isDemo = false;

    if (!isSupabaseConfigured || !supabase) {
      reviews = demoStore.getReviews().filter((r) => r.book_id === bookId);
      isDemo = true;
    } else {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, profile:profiles(full_name)')
        .eq('book_id', bookId);

      if (error) return { data: null, error: error.message, isDemo: false };
      reviews = (data ?? []).map((r: Record<string, unknown>) => ({
        ...(r as unknown as BookReview),
        user_name: (r.profile as { full_name?: string } | null)?.full_name ?? 'Student',
      }));
    }

    if (sortBy === 'helpful') {
      reviews.sort((a, b) => (b.helpful_votes ?? 0) - (a.helpful_votes ?? 0));
    } else if (sortBy === 'highest') {
      reviews.sort((a, b) => b.rating - a.rating);
    } else {
      reviews.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return { data: reviews, error: null, isDemo };
  },

  async getMyReviews(userId: string): Promise<ServiceResult<BookReview[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const reviews = demoStore
        .getReviews()
        .filter((r) => r.user_id === userId)
        .map((r) => ({ ...r, book: books.find((b) => b.id === r.book_id) }));
      return { data: reviews, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('reviews')
      .select('*, book:books(id, title, author, cover_url)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as BookReview[]) ?? [], error: null, isDemo: false };
  },

  async upsertReview(
    userId: string,
    userName: string,
    bookId: string,
    rating: number,
    comment: string
  ): Promise<ServiceResult<BookReview>> {
    if (!isSupabaseConfigured || !supabase) {
      const reviews = demoStore.getReviews();
      const existingIdx = reviews.findIndex((r) => r.user_id === userId && r.book_id === bookId);
      const now = new Date().toISOString();
      let saved: BookReview;

      if (existingIdx >= 0) {
        saved = { ...reviews[existingIdx], rating, comment: comment.trim(), updated_at: now };
        reviews[existingIdx] = saved;
      } else {
        saved = {
          id: `rev-${Date.now()}`,
          book_id: bookId,
          user_id: userId,
          user_name: userName,
          rating,
          comment: comment.trim(),
          helpful_votes: 0,
          created_at: now,
        };
        reviews.unshift(saved);
      }
      demoStore.setReviews(reviews);

      const bookReviews = reviews.filter((r) => r.book_id === bookId);
      const avg = bookReviews.reduce((acc, r) => acc + r.rating, 0) / bookReviews.length;
      const books = demoStore.getBooks();
      const bIdx = books.findIndex((b) => b.id === bookId);
      if (bIdx >= 0) {
        books[bIdx] = {
          ...books[bIdx],
          average_rating: Number(avg.toFixed(1)),
          total_reviews: bookReviews.length,
        };
        demoStore.setBooks(books);
      }

      return { data: saved, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('reviews')
      .upsert(
        {
          user_id: userId,
          book_id: bookId,
          rating,
          comment: comment.trim(),
        },
        { onConflict: 'user_id,book_id' }
      )
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: { ...(data as BookReview), user_name: userName }, error: null, isDemo: false };
  },

  async voteHelpful(reviewId: string): Promise<ServiceResult<number>> {
    if (!isSupabaseConfigured || !supabase) {
      const reviews = demoStore.getReviews();
      const idx = reviews.findIndex((r) => r.id === reviewId);
      if (idx === -1) return { data: null, error: 'Review not found.', isDemo: true };
      const nextVotes = (reviews[idx].helpful_votes ?? 0) + 1;
      reviews[idx] = { ...reviews[idx], helpful_votes: nextVotes };
      demoStore.setReviews(reviews);
      return { data: nextVotes, error: null, isDemo: true };
    }

    const { data, error } = await supabase.rpc('vote_review_helpful', { p_review_id: reviewId });
    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: Number(data), error: null, isDemo: false };
  },

  async deleteReview(reviewId: string, userId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const reviews = demoStore.getReviews().filter((r) => !(r.id === reviewId && r.user_id === userId));
      demoStore.setReviews(reviews);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase.from('reviews').delete().eq('id', reviewId).eq('user_id', userId);
    return { data: null, error: error?.message ?? null, isDemo: false };
  },
};
