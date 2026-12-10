import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookCheck, CheckCircle2, Clock, Eye, GraduationCap, History, MessageSquare, Star, Trash2 } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { reviewService } from '@/services/reviews/reviewService';
import { learningPathService } from '@/services/learningPaths/learningPathService';
import { bookService } from '@/services/books/bookService';
import { demoStore } from '@/services/demoStore';
import { formatDate } from '@/utils/format';
import type { Book, BookReview, BorrowRecord, LearningPath } from '@/types';

type ActivityTab = 'history' | 'reviews' | 'progress';

export function ReadingActivityPage({ initialTab = 'history' }: { initialTab?: ActivityTab }) {
  const { user, isDemo } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<ActivityTab>(initialTab);
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      borrowingService.getMyBorrowings(user.id),
      reviewService.getMyReviews(user.id),
      learningPathService.listMyPaths(user.id),
      bookService.listBooks({}),
    ]).then(([bRes, rRes, pRes, booksRes]) => {
      setBorrows(bRes.data ?? []);
      setReviews(rRes.data ?? []);
      setPaths(pRes.data ?? []);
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

  const completedBooks = useMemo(() => borrows.filter((b) => b.status === 'returned'), [borrows]);
  const activeLoans = useMemo(
    () => borrows.filter((b) => b.status === 'active' || b.status === 'overdue'),
    [borrows]
  );

  const categoryActivity = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of borrows) {
      const cat = b.book?.category || 'General';
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
  }, [borrows]);

  const topGenre = useMemo(() => {
    if (categoryActivity.length === 0) return '—';
    return [...categoryActivity].sort((a, b) => b.count - a.count)[0].category;
  }, [categoryActivity]);

  const avgRatingGiven = useMemo(() => {
    if (reviews.length === 0) return '—';
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    return `${avg.toFixed(1)} ★`;
  }, [reviews]);

  const activeMonthsCount = useMemo(() => {
    const months = new Set(borrows.map((b) => new Date(b.borrow_date).toISOString().slice(0, 7)));
    return months.size;
  }, [borrows]);

  const handleDeleteReview = async (id: string) => {
    if (!user) return;
    const res = await reviewService.deleteReview(id, user.id);
    if (res.error) {
      toast({ type: 'error', title: 'Could not delete review', description: res.error });
      return;
    }
    setReviews((prev) => prev.filter((r) => r.id !== id));
    toast({ type: 'info', title: 'Review deleted' });
  };

  return (
    <DashboardLayout
      title="Reading Activity"
      subtitle="Track your borrowing timeline, completed books, reviews, and learning milestones."
    >
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {(
          [
            { key: 'history', label: `History (${borrows.length})` },
            { key: 'reviews', label: `My Reviews (${reviews.length})` },
            { key: 'progress', label: `Progress (${paths.length} Paths)` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              tab === t.key
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'history' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#94A39C]">Currently Borrowed</p>
                <p className="text-2xl font-bold font-mono-tech mt-1">{activeLoans.length}</p>
              </div>
              <History className="w-5 h-5 text-[#14DCC0]" />
            </div>
            <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#94A39C]">Completed & Returned</p>
                <p className="text-2xl font-bold font-mono-tech mt-1">{completedBooks.length}</p>
              </div>
              <BookCheck className="w-5 h-5 text-[#10B981]" />
            </div>
            <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#94A39C]">Active Months</p>
                <p className="text-2xl font-bold font-mono-tech mt-1">{activeMonthsCount}</p>
              </div>
              <Clock className="w-5 h-5 text-[#14DCC0]" />
            </div>
            <div className="glass-panel rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#94A39C]">Avg Rating Given</p>
                <p className="text-2xl font-bold font-mono-tech mt-1">{avgRatingGiven}</p>
              </div>
              <Star className="w-5 h-5 text-[#10B981]" />
            </div>
          </div>

          <div className="glass-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#94A39C]">
              Personal Insight: Top category is <strong className="text-[#14DCC0]">{topGenre}</strong> •{' '}
              {borrows.length} total loans recorded this year.
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 glass-panel rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold">Favorite Categories</h2>
              {loading ? (
                <Skeleton className="h-52" />
              ) : categoryActivity.length === 0 ? (
                <p className="text-xs text-[#94A39C]">Borrow books to see your category breakdown.</p>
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
                <h2 className="text-sm font-semibold">Reading Timeline</h2>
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
                            {rec.return_date ? ` • Completed ${formatDate(rec.return_date)}` : ''}
                          </p>
                        </div>
                        <Badge variant={rec.status === 'returned' ? 'emerald' : 'teal'}>
                          {rec.status === 'returned' ? 'Completed' : rec.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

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
        </div>
      ) : tab === 'reviews' ? (
        reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No reviews written yet"
            description="Open any book in Discover to rate it and share your thoughts."
            action={
              <Link to="/discover">
                <Button size="sm">Explore Books</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div key={rev.id} className="glass-panel rounded-xl p-5 flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <Link
                      to={`/books/${rev.book_id}`}
                      className="text-sm font-semibold text-[#F5F7F6] hover:text-[#14DCC0]"
                    >
                      {rev.book?.title || 'Book Review'}
                    </Link>
                    <Badge variant="emerald">{rev.rating} ★</Badge>
                  </div>
                  <p className="text-xs text-[#94A39C]">{formatDate(rev.created_at)}</p>
                  <p className="text-sm text-[#F5F7F6]/90 pt-1">{rev.comment}</p>
                </div>
                <button
                  onClick={() => handleDeleteReview(rev.id)}
                  className="text-[#94A39C] hover:text-rose-400 p-1.5 cursor-pointer"
                  aria-label="Delete review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-5">
          {paths.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No active learning paths"
              description="Create a structured learning pathway in Discover → Learning Paths to track milestones here."
              action={
                <Link to="/learning-paths">
                  <Button size="sm">Create Learning Path</Button>
                </Link>
              }
            />
          ) : (
            paths.map((path) => {
              const done = path.milestones.filter((m) => m.completed).length;
              const total = path.milestones.length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={path.id} className="glass-panel rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold">{path.goal}</h3>
                      <p className="text-xs text-[#94A39C]">
                        {done} of {total} milestones completed ({pct}%)
                      </p>
                    </div>
                    <Link to="/learning-paths">
                      <Button variant="secondary" size="sm">
                        Manage Path
                      </Button>
                    </Link>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#10B981] to-[#14DCC0]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {path.milestones.map((m) => (
                      <div
                        key={m.id}
                        className="p-2.5 rounded-lg bg-[#050807]/70 border border-white/[0.06] flex items-center gap-2 text-xs"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${m.completed ? 'text-[#10B981]' : 'text-white/20'}`}
                        />
                        <span className="truncate">{m.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
