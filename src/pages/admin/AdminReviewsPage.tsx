import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { bookService } from '@/services/books/bookService';
import { demoStore } from '@/services/demoStore';
import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { formatDate } from '@/utils/format';
import type { Book, BookReview } from '@/types';

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState<(BookReview & { book?: Book })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!isSupabaseConfigured || !supabase) {
        const books = demoStore.getBooks();
        const revs = demoStore.getReviews().map((r) => ({
          ...r,
          book: books.find((b) => b.id === r.book_id),
        }));
        setReviews(revs);
        setLoading(false);
        return;
      }
      const [revRes, booksRes] = await Promise.all([
        supabase.from('reviews').select('*, profile:profiles(full_name)').order('created_at', { ascending: false }),
        bookService.listBooks({}),
      ]);
      const books = booksRes.data ?? [];
      const mapped = (revRes.data ?? []).map((r: Record<string, unknown>) => ({
        ...(r as unknown as BookReview),
        user_name: (r.profile as { full_name?: string } | null)?.full_name ?? 'Student',
        book: books.find((b) => b.id === r.book_id),
      }));
      setReviews(mapped);
      setLoading(false);
    }
    void load();
  }, []);

  return (
    <DashboardLayout mode="admin" title="Reader Reviews" subtitle="Monitor student ratings and feedback across the catalog.">
      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-[#94A39C]">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-[#94A39C]">No reviews found.</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} className="glass-panel rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <Link to={`/books/${rev.book_id}`} className="text-sm font-semibold text-[#F5F7F6] hover:text-[#14DCC0]">
                  {rev.book?.title || rev.book_id}
                </Link>
                <Badge variant="emerald">{rev.rating} ★</Badge>
              </div>
              <p className="text-xs text-[#94A39C]">
                By {rev.user_name || 'Student'} • {formatDate(rev.created_at)}
              </p>
              <p className="text-sm text-[#F5F7F6]/90">{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}
