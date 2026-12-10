import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookCheck, Clock, Eye, History, Star } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { reviewService } from '@/services/reviews/reviewService';
import { bookService } from '@/services/books/bookService';
import { demoStore } from '@/services/demoStore';
import { formatDate } from '@/utils/format';
import type { Book, BookReview, BorrowRecord } from '@/types';

export function ReadingHistoryPage() {
  const { user, isDemo } = useAuth();
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      borrowingService.getMyBorrowings(user.id),
      reviewService.getMyReviews(user.id),
      bookService.listBooks({}),
    ]).then(([bRes, rRes, booksRes]) => {
      setBorrows(bRes.data ?? []);
      setReviews(rRes.data ?? []);
      if (isDemo && booksRes.data) {
        const recentIds = demoStore.getRecentlyViewed();
        setRecentBooks(
          recentIds
            .map((id) => booksRes.data!.find((b) => b.id === id))
            .filter((b): b is Book => Boolean(b))
        );
      } else {
        setRecentBooks((booksRes.data ?? []).slice(0, 4));
      }
      setLoading(false);
    });
  }, [user, isDemo]);

  const returned = useMemo(() => borrows.filter((b) => b.status === 'returned'), [borrows]);

  const categoryActivity = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of borrows) {
      const cat = b.book?.category || 'General';
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
  }, [borrows]);

  return (
    <DashboardLayout
      title="Reading History"
      subtitle="Timeline of your borrowed & returned books, ratings given, and recently viewed titles."
    >
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A39C]">Total Borrowed</p>
            <p className="text-2xl font-bold font-mono-tech mt-1">{borrows.length}</p>
          </div>
          <History className="w-5 h-5 text-[#14DCC0]" />
        </div>
        <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A39C]">Completed & Returned</p>
            <p className="text-2xl font-bold font-mono-tech mt-1">{returned.length}</p>
          </div>
          <BookCheck className="w-5 h-5 text-[#10B981]" />
        </div>
        <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A39C]">Reviews Written</p>
            <p className="text-2xl font-bold font-mono-tech mt-1">{reviews.length}</p>
          </div>
          <Star className="w-5 h-5 text-[#10B981]" />
        </div>
      </div>

      {/* Category Activity Chart & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-panel rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Reading by Category</h2>
          {loading ? (
            <Skeleton className="h-52" />
          ) : categoryActivity.length === 0 ? (
            <p className="text-xs text-[#94A39C]">Borrow books to visualize your category breakdown.</p>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryActivity}>
                  <XAxis dataKey="category" stroke="#94A39C" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E1714',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 glass-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#14DCC0]" />
            <h2 className="text-sm font-semibold">Borrowing Timeline</h2>
          </div>

          {loading ? (
            <Skeleton className="h-52" />
          ) : borrows.length === 0 ? (
            <p className="text-xs text-[#94A39C]">No borrowing history recorded yet.</p>
          ) : (
            <div className="space-y-3 border-l border-white/[0.1] pl-4 ml-2">
              {borrows.map((rec) => (
                <div key={rec.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-4 ring-[#050807]" />
                  <div className="p-3 rounded-lg bg-[#050807]/70 border border-white/[0.06] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/books/${rec.book_id}`}
                        className="text-xs font-semibold text-[#F5F7F6] hover:text-[#14DCC0] truncate block"
                      >
                        {rec.book?.title || 'Library Book'}
                      </Link>
                      <p className="text-[11px] text-[#94A39C]">
                        Borrowed {formatDate(rec.borrow_date)}
                        {rec.return_date ? ` • Returned ${formatDate(rec.return_date)}` : ''}
                      </p>
                    </div>
                    <Badge variant={rec.status === 'returned' ? 'emerald' : 'teal'}>{rec.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed */}
      <div className="glass-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#14DCC0]" />
          <h2 className="text-sm font-semibold">Recently Viewed</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {recentBooks.slice(0, 4).map((b) => (
            <Link
              key={b.id}
              to={`/books/${b.id}`}
              className="p-3.5 rounded-lg bg-[#050807]/70 border border-white/[0.06] hover:border-[#10B981]/40 transition-colors"
            >
              <p className="text-xs font-semibold text-[#F5F7F6] line-clamp-1">{b.title}</p>
              <p className="text-[11px] text-[#94A39C] mt-0.5 truncate">{b.author}</p>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
