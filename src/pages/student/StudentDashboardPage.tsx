import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookCheck,
  BookOpen,
  CalendarClock,
  CalendarPlus,
  Clock,
  Eye,
  Heart,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { BookCard } from '@/components/books/BookCard';
import { BookGridSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { bookService } from '@/services/books/bookService';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { wishlistService } from '@/services/wishlist/wishlistService';
import { reviewService } from '@/services/reviews/reviewService';
import { demoStore } from '@/services/demoStore';
import { daysRemaining, formatDate } from '@/utils/format';
import type { Book, BookReview, BorrowRecord, WishlistItem } from '@/types';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [books, setBooks] = useState<Book[]>([]);
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [customizing, setCustomizing] = useState(false);
  const [widgetsConfig, setWidgetsConfig] = useState<Record<string, boolean>>({});
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setWidgetsConfig(demoStore.getDashboardWidgets(user.id));
  }, [user]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      const [booksRes, borrowsRes, wishRes, revRes] = await Promise.all([
        bookService.listBooks({ sortBy: 'popular' }),
        borrowingService.getMyBorrowings(user.id),
        wishlistService.getMyWishlist(user.id),
        reviewService.getMyReviews(user.id),
      ]);
      if (!active) return;
      setBooks(booksRes.data ?? []);
      setBorrows(borrowsRes.data ?? []);
      setWishlist(wishRes.data ?? []);
      setReviews(revRes.data ?? []);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const wishlistIds = useMemo(() => new Set(wishlist.map((w) => w.book_id)), [wishlist]);

  const handleToggleWishlist = async (bookId: string) => {
    if (!user) return;
    if (wishlistIds.has(bookId)) {
      await wishlistService.removeFromWishlist(user.id, bookId);
      setWishlist((prev) => prev.filter((w) => w.book_id !== bookId));
      toast({ type: 'info', title: 'Removed from Saved' });
    } else {
      const res = await wishlistService.addToWishlist(user.id, bookId);
      if (res.data) {
        setWishlist((prev) => [res.data!, ...prev]);
        toast({ type: 'success', title: 'Saved to My Library' });
      }
    }
  };

  const handleQuickBorrow = async (bookId: string) => {
    if (!user) return;
    setActionId(bookId);
    const res = await borrowingService.requestBorrow(user.id, bookId);
    setActionId(null);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Borrow declined', description: res.error ?? undefined });
      return;
    }
    setBorrows((prev) => [res.data!, ...prev]);
    setBooks((prev) =>
      prev.map((b) => (b.id === bookId ? { ...b, available_copies: Math.max(0, b.available_copies - 1) } : b))
    );
    toast({ type: 'success', title: 'Borrowed successfully', description: `Due ${formatDate(res.data.due_date)}` });
  };

  const handleQuickRenew = async (borrowId: string) => {
    if (!user) return;
    setActionId(borrowId);
    const res = await borrowingService.renewBorrowing(borrowId, user.id);
    setActionId(null);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Renewal declined', description: res.error ?? undefined });
      return;
    }
    setBorrows((prev) => prev.map((b) => (b.id === borrowId ? { ...b, ...res.data } : b)));
    toast({ type: 'success', title: 'Renewed (+7 days)' });
  };

  const handleQuickReturn = async (borrowId: string) => {
    if (!user) return;
    setActionId(borrowId);
    const res = await borrowingService.requestReturn(borrowId, user.id);
    setActionId(null);
    if (res.error) {
      toast({ type: 'error', title: 'Return failed', description: res.error });
      return;
    }
    setBorrows((prev) => prev.map((b) => (b.id === borrowId ? { ...b, status: 'return_requested' } : b)));
    toast({ type: 'success', title: 'Return requested' });
  };

  const toggleWidget = (key: string) => {
    if (!user) return;
    const next = { ...widgetsConfig, [key]: !(widgetsConfig[key] ?? true) };
    setWidgetsConfig(next);
    demoStore.setDashboardWidgets(user.id, next);
  };

  const totalAvailable = useMemo(
    () => books.reduce((sum, b) => sum + (Number.isFinite(b.available_copies) ? b.available_copies : 0), 0),
    [books]
  );
  const activeBorrows = useMemo(
    () => borrows.filter((b) => b.status === 'active' || b.status === 'overdue' || b.status === 'return_requested'),
    [borrows]
  );
  const returnedBorrows = useMemo(() => borrows.filter((b) => b.status === 'returned'), [borrows]);
  const pendingBorrows = useMemo(() => borrows.filter((b) => b.status === 'pending'), [borrows]);

  const weeklyCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    return borrows.filter((b) => new Date(b.borrow_date).getTime() >= weekAgo).length;
  }, [borrows]);

  const dailySuggestion = useMemo(() => {
    const borrowedIds = new Set(borrows.map((b) => b.book_id));
    const favs = new Set(user?.favorite_categories || []);
    return (
      books.find((b) => !borrowedIds.has(b.id) && b.available_copies > 0 && favs.has(b.category)) ||
      books.find((b) => !borrowedIds.has(b.id) && b.available_copies > 0) ||
      books[0]
    );
  }, [books, borrows, user]);

  const recentlyViewed = useMemo(() => {
    const ids = demoStore.getRecentlyViewed();
    return ids.map((id) => books.find((b) => b.id === id)).filter((b): b is Book => Boolean(b)).slice(0, 4);
  }, [books]);

  const recommendedBooks = useMemo(() => {
    if (!user) return books.slice(0, 4);
    const favs = new Set(user.favorite_categories);
    const matched = books.filter((b) => favs.has(b.category));
    return (matched.length >= 4 ? matched : books).slice(0, 4);
  }, [books, user]);

  const popularThisWeek = useMemo(
    () => [...books].sort((a, b) => b.total_reviews - a.total_reviews).slice(0, 4),
    [books]
  );

  const activityData = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((month, idx) => {
      const count = borrows.filter((b) => new Date(b.borrow_date).getMonth() === (idx + 6) % 12).length;
      return { month, books: count };
    });
  }, [borrows]);

  const achievements = useMemo(
    () => [
      { label: 'First Borrow', unlocked: borrows.length >= 1 },
      { label: 'First Completion', unlocked: returnedBorrows.length >= 1 },
      { label: 'Book Critic', unlocked: reviews.length >= 1 },
      { label: 'Curator', unlocked: wishlist.length >= 3 },
    ],
    [borrows.length, returnedBorrows.length, reviews.length, wishlist.length]
  );

  const kpiCards = [
    { label: 'Books Available', value: totalAvailable, icon: BookOpen, accent: 'text-[#10B981]' },
    { label: 'Currently Borrowed', value: activeBorrows.length, icon: BookCheck, accent: 'text-[#14DCC0]' },
    { label: 'Saved Wishlist', value: wishlist.length, icon: Heart, accent: 'text-[#10B981]' },
    { label: 'Books Completed', value: returnedBorrows.length, icon: Sparkles, accent: 'text-[#14DCC0]' },
    { label: 'Pending Requests', value: pendingBorrows.length, icon: Clock, accent: 'text-amber-300' },
  ];

  const isVisible = (key: string) => widgetsConfig[key] ?? true;

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.full_name?.split(' ')[0] || 'Student'}`}
      subtitle="Discover something worth reading today."
    >
      <div className="flex justify-end -mt-2">
        <Button variant="ghost" size="sm" onClick={() => setCustomizing(true)}>
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#14DCC0]" />
          Customize Widgets
        </Button>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          : kpiCards.map((w) => {
              const Icon = w.icon;
              return (
                <div key={w.label} className="glass-panel rounded-xl p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#94A39C]">{w.label}</span>
                    <Icon className={`w-4 h-4 ${w.accent}`} />
                  </div>
                  <p className="text-2xl font-bold font-mono-tech text-[#F5F7F6]">{w.value}</p>
                </div>
              );
            })}
      </div>

      {/* Daily Suggestion + Goal Tracker */}
      {(isVisible('dailySuggestion') || isVisible('goalTracker')) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {isVisible('dailySuggestion') && dailySuggestion && (
            <div className="lg:col-span-7 glass-panel rounded-xl p-5 flex flex-col justify-between gap-4 border border-[#10B981]/20">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge variant="teal">Daily Reading Suggestion</Badge>
                  <h2 className="text-lg font-semibold mt-2">{dailySuggestion.title}</h2>
                  <p className="text-xs text-[#94A39C]">
                    {dailySuggestion.author} • {dailySuggestion.category}
                  </p>
                </div>
                <Badge variant="emerald">{dailySuggestion.available_copies} avail</Badge>
              </div>
              <p className="text-xs text-[#F5F7F6]/85 line-clamp-2">{dailySuggestion.description}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={dailySuggestion.available_copies <= 0}
                  loading={actionId === dailySuggestion.id}
                  onClick={() => handleQuickBorrow(dailySuggestion.id)}
                >
                  <BookCheck className="w-3.5 h-3.5" />
                  Quick Borrow
                </Button>
                <Link to={`/books/${dailySuggestion.id}`}>
                  <Button variant="secondary" size="sm">
                    View Details
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {isVisible('goalTracker') && (
            <div className="lg:col-span-5 glass-panel rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#14DCC0]" />
                  <h2 className="text-sm font-semibold">Semester Goal & Milestones</h2>
                </div>
                <span className="font-mono-tech text-xs text-[#10B981]">
                  {weeklyCount} borrowed this week
                </span>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#94A39C]">Completed Books</span>
                  <span className="font-mono-tech text-[#F5F7F6]">{returnedBorrows.length} / 6</span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#10B981] to-[#14DCC0]"
                    style={{ width: `${Math.min(100, Math.round((returnedBorrows.length / 6) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {achievements.map((a) => (
                  <Badge key={a.label} variant={a.unlocked ? 'emerald' : 'neutral'}>
                    <Award className="w-3 h-3" />
                    {a.label}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Continue Reading */}
      {isVisible('continueReading') && activeBorrows.length > 0 && (
        <section className="glass-panel rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Continue Reading — Quick Actions</h2>
            <Link to="/my-library" className="text-xs text-[#14DCC0] hover:underline">
              Open My Library
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeBorrows.slice(0, 4).map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 rounded-lg bg-[#050807]/70 border border-white/[0.06] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <Link
                    to={`/books/${rec.book_id}`}
                    className="text-xs font-semibold text-[#F5F7F6] hover:text-[#14DCC0] truncate block"
                  >
                    {rec.book?.title || 'Borrowed Book'}
                  </Link>
                  <p className="text-[11px] text-[#94A39C]">Due {formatDate(rec.due_date)}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {rec.status === 'active' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={actionId === rec.id}
                      onClick={() => handleQuickRenew(rec.id)}
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {(rec.status === 'active' || rec.status === 'overdue') && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={actionId === rec.id}
                      onClick={() => handleQuickReturn(rec.id)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Return
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Return Dates & Reading Activity */}
      {(isVisible('upcomingReturns') || isVisible('readingActivity')) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {isVisible('upcomingReturns') && (
            <div className="lg:col-span-5 glass-panel rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#14DCC0]" />
                  <h2 className="text-sm font-semibold">Upcoming Return Dates</h2>
                </div>
                <Link to="/my-library" className="text-xs text-[#14DCC0] hover:underline">
                  View all
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14" />
                  <Skeleton className="h-14" />
                </div>
              ) : activeBorrows.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No active borrowings"
                  description="Borrow a book from Discover to track its return schedule here."
                  action={
                    <Link to="/discover">
                      <Button size="sm">Explore Catalog</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {activeBorrows.slice(0, 4).map((rec) => {
                    const rem = daysRemaining(rec.due_date);
                    const overdue = rem < 0 || rec.status === 'overdue';
                    return (
                      <div
                        key={rec.id}
                        className="p-3 rounded-lg bg-[#050807]/70 border border-white/[0.06] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F5F7F6] truncate">
                            {rec.book?.title || 'Library Book'}
                          </p>
                          <p className="text-[11px] text-[#94A39C]">Due {formatDate(rec.due_date)}</p>
                        </div>
                        <Badge variant={overdue ? 'rose' : rem <= 3 ? 'amber' : 'emerald'}>
                          {overdue ? `${Math.abs(rem)}d overdue` : `${rem}d left`}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {isVisible('readingActivity') && (
            <div className="lg:col-span-7 glass-panel rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold">Your Reading Activity</h2>
                  <p className="text-xs text-[#94A39C]">Monthly borrowing activity from your records</p>
                </div>
                <Link to="/reading-activity" className="text-xs text-[#14DCC0] hover:underline">
                  Full activity
                </Link>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activityData}>
                    <defs>
                      <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A39C" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E1714',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#F5F7F6',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="books"
                      stroke="#14DCC0"
                      strokeWidth={2}
                      fill="url(#emeraldArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Recently Viewed */}
      {isVisible('recentlyViewed') && recentlyViewed.length > 0 && (
        <section className="glass-panel rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#14DCC0]" />
            <h2 className="text-sm font-semibold">Recently Viewed Books</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentlyViewed.map((b) => (
              <Link
                key={b.id}
                to={`/books/${b.id}`}
                className="p-3 rounded-lg bg-[#050807]/70 border border-white/[0.06] hover:border-[#10B981]/35 transition-colors"
              >
                <p className="text-xs font-semibold text-[#F5F7F6] truncate">{b.title}</p>
                <p className="text-[11px] text-[#94A39C] truncate mt-0.5">{b.author}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Curated Book Sections */}
      {[
        { title: 'Recommended for You', actionTo: '/recommendations', actionLabel: 'Open AI Engine', items: recommendedBooks },
        { title: 'Popular This Week', actionTo: '/discover?sort=popular', actionLabel: 'See all', items: popularThisWeek },
      ].map((section) => (
        <section key={section.title} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#F5F7F6]">{section.title}</h2>
            <Link
              to={section.actionTo}
              className="text-xs text-[#14DCC0] hover:underline inline-flex items-center gap-1"
            >
              {section.actionLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {loading ? (
            <BookGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {section.items.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  inWishlist={wishlistIds.has(book.id)}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          )}
        </section>
      ))}

      {/* Customize Widgets Modal */}
      <Modal
        open={customizing}
        onClose={() => setCustomizing(false)}
        title="Customize Dashboard Widgets"
        description="Choose which sections appear on your Home overview."
      >
        <div className="space-y-2.5 text-xs">
          {[
            { key: 'dailySuggestion', label: 'Daily Reading Suggestion' },
            { key: 'goalTracker', label: 'Semester Goal & Achievement Milestones' },
            { key: 'continueReading', label: 'Continue Reading (Quick Actions)' },
            { key: 'upcomingReturns', label: 'Upcoming Return Dates' },
            { key: 'readingActivity', label: 'Reading Activity Chart' },
            { key: 'recentlyViewed', label: 'Recently Viewed Books' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3 rounded-lg bg-[#050807] border border-white/[0.08] cursor-pointer"
            >
              <span className="text-[#F5F7F6]">{item.label}</span>
              <input
                type="checkbox"
                checked={isVisible(item.key)}
                onChange={() => toggleWidget(item.key)}
                className="accent-[#10B981] w-4 h-4"
              />
            </label>
          ))}
        </div>
      </Modal>
    </DashboardLayout>
  );
}
