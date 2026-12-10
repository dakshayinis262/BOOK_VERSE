import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookCheck,
  BookMarked,
  CalendarPlus,
  Heart,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { BookCover } from '@/components/books/BookCover';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { reservationService } from '@/services/reservations/reservationService';
import { wishlistService } from '@/services/wishlist/wishlistService';
import { requestService } from '@/services/requests/requestService';
import { daysRemaining, formatDate } from '@/utils/format';
import type { BookReservation, BookResourceRequest, BorrowRecord, WishlistItem } from '@/types';

type LibraryTab = 'saved' | 'borrowed' | 'requests' | 'history';

export function MyLibraryPage({ initialTab = 'borrowed' }: { initialTab?: LibraryTab }) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<LibraryTab>(initialTab);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [reservations, setReservations] = useState<BookReservation[]>([]);
  const [bookRequests, setBookRequests] = useState<BookResourceRequest[]>([]);
  const [wishSearch, setWishSearch] = useState('');
  const [wishPriority, setWishPriority] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [wishShelf, setWishShelf] = useState<'All' | 'To Read' | 'Coursework' | 'Reference' | 'Favorites'>('All');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  // New book request form state
  const [reqTitle, setReqTitle] = useState('');
  const [reqAuthor, setReqAuthor] = useState('');
  const [reqIsbn, setReqIsbn] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      wishlistService.getMyWishlist(user.id),
      borrowingService.getMyBorrowings(user.id),
      reservationService.getMyReservations(user.id),
      requestService.listMyRequests(user.id),
    ]).then(([wRes, bRes, rRes, reqRes]) => {
      setWishlist(wRes.data ?? []);
      setBorrows(bRes.data ?? []);
      setReservations(rRes.data ?? []);
      setBookRequests(reqRes.data ?? []);
      setLoading(false);
    });
  }, [user]);

  const activeBorrows = useMemo(
    () =>
      borrows.filter(
        (b) => b.status === 'active' || b.status === 'overdue' || b.status === 'return_requested'
      ),
    [borrows]
  );
  const pendingBorrows = useMemo(() => borrows.filter((b) => b.status === 'pending'), [borrows]);
  const returnedBorrows = useMemo(() => borrows.filter((b) => b.status === 'returned'), [borrows]);
  const activeReservations = useMemo(
    () => reservations.filter((r) => r.status === 'waiting' || r.status === 'available'),
    [reservations]
  );

  const filteredWishlist = useMemo(() => {
    return wishlist.filter((w) => {
      const matchPriority = wishPriority === 'All' || (w.priority || 'Medium') === wishPriority;
      const matchShelf =
        wishShelf === 'All' ||
        (wishShelf === 'Favorites' ? Boolean(w.is_favorite) : (w.shelf || 'To Read') === wishShelf);
      const q = wishSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        w.book?.title.toLowerCase().includes(q) ||
        w.book?.author.toLowerCase().includes(q) ||
        (w.custom_tag && w.custom_tag.toLowerCase().includes(q));
      return matchPriority && matchShelf && matchQ;
    });
  }, [wishlist, wishSearch, wishPriority, wishShelf]);

  const dueSoonCount = useMemo(
    () => activeBorrows.filter((b) => daysRemaining(b.due_date) <= 3).length,
    [activeBorrows]
  );

  const handleBorrowFromWishlist = async (bookId: string) => {
    if (!user) return;
    const res = await borrowingService.requestBorrow(user.id, bookId);
    if (res.error) {
      toast({ type: 'error', title: 'Borrow failed', description: res.error });
      return;
    }
    if (res.data) setBorrows((prev) => [res.data!, ...prev]);
    toast({ type: 'success', title: 'Book borrowed successfully' });
  };

  const handleRemoveWishlist = async (bookId: string) => {
    if (!user) return;
    await wishlistService.removeFromWishlist(user.id, bookId);
    setWishlist((prev) => prev.filter((w) => w.book_id !== bookId));
    toast({ type: 'info', title: 'Removed from Saved' });
  };

  const handlePriorityChange = async (bookId: string, priority: 'High' | 'Medium' | 'Low') => {
    if (!user) return;
    await wishlistService.updateWishlistMeta(user.id, bookId, { priority });
    setWishlist((prev) => prev.map((w) => (w.book_id === bookId ? { ...w, priority } : w)));
    toast({ type: 'success', title: `Priority set to ${priority}` });
  };

  const handleShelfChange = async (
    bookId: string,
    shelf: 'To Read' | 'Coursework' | 'Reference' | 'Favorites'
  ) => {
    if (!user) return;
    await wishlistService.updateWishlistMeta(user.id, bookId, { shelf });
    setWishlist((prev) => prev.map((w) => (w.book_id === bookId ? { ...w, shelf } : w)));
    toast({ type: 'success', title: `Moved to ${shelf}` });
  };

  const handleToggleFavorite = async (bookId: string, current?: boolean) => {
    if (!user) return;
    const next = !current;
    await wishlistService.updateWishlistMeta(user.id, bookId, { is_favorite: next });
    setWishlist((prev) => prev.map((w) => (w.book_id === bookId ? { ...w, is_favorite: next } : w)));
  };

  const handleRequestReturn = async (borrowId: string) => {
    if (!user) return;
    setActionId(borrowId);
    const res = await borrowingService.requestReturn(borrowId, user.id);
    setActionId(null);
    if (res.error) {
      toast({ type: 'error', title: 'Return request failed', description: res.error });
      return;
    }
    setBorrows((prev) =>
      prev.map((b) => (b.id === borrowId ? { ...b, status: 'return_requested' } : b))
    );
    toast({ type: 'success', title: 'Return requested' });
  };

  const handleRenew = async (borrowId: string) => {
    if (!user) return;
    setActionId(borrowId);
    const res = await borrowingService.renewBorrowing(borrowId, user.id);
    setActionId(null);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Renewal declined', description: res.error ?? undefined });
      return;
    }
    setBorrows((prev) => prev.map((b) => (b.id === borrowId ? { ...b, ...res.data } : b)));
    toast({
      type: 'success',
      title: 'Loan renewed (+7 days)',
      description: `New due date: ${formatDate(res.data.due_date)}`,
    });
  };

  const handleCancelReservation = async (resId: string) => {
    if (!user) return;
    await reservationService.cancelReservation(resId, user.id);
    setReservations((prev) => prev.map((r) => (r.id === resId ? { ...r, status: 'cancelled' } : r)));
    toast({ type: 'info', title: 'Reservation cancelled' });
  };

  const handleSubmitBookRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!reqTitle.trim() || !reqAuthor.trim() || !reqReason.trim()) {
      toast({ type: 'error', title: 'Title, author, and reason are required' });
      return;
    }
    setSubmittingReq(true);
    const res = await requestService.submitRequest(
      user.id,
      user.full_name,
      reqTitle,
      reqAuthor,
      reqReason,
      reqIsbn
    );
    setSubmittingReq(false);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Request failed', description: res.error ?? undefined });
      return;
    }
    setBookRequests((prev) => [res.data!, ...prev]);
    setReqTitle('');
    setReqAuthor('');
    setReqIsbn('');
    setReqReason('');
    toast({ type: 'success', title: 'Book acquisition request submitted' });
  };

  const tabs: { key: LibraryTab; label: string; count: number }[] = [
    { key: 'saved', label: 'Saved', count: wishlist.length },
    { key: 'borrowed', label: 'Borrowed', count: activeBorrows.length },
    {
      key: 'requests',
      label: 'Requests',
      count: pendingBorrows.length + activeReservations.length + bookRequests.length,
    },
    { key: 'history', label: 'History', count: returnedBorrows.length },
  ];

  const renderBorrowList = (list: BorrowRecord[], emptyTitle: string) =>
    list.length === 0 ? (
      <EmptyState
        icon={BookMarked}
        title={emptyTitle}
        description="Explore the catalog to borrow or reserve books."
        action={
          <Link to="/discover">
            <Button size="sm">Explore Library</Button>
          </Link>
        }
      />
    ) : (
      <div className="space-y-3">
        {list.map((rec) => {
          const rem = daysRemaining(rec.due_date);
          const isOverdue = rec.status === 'overdue' || (rec.status === 'active' && rem < 0);
          return (
            <div
              key={rec.id}
              className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <Link to={`/books/${rec.book_id}`} className="w-16 h-20 rounded-lg overflow-hidden shrink-0">
                  <BookCover
                    src={rec.book?.cover_url}
                    title={rec.book?.title || 'Book'}
                    author={rec.book?.author || ''}
                    category={rec.book?.category}
                    className="w-full h-full"
                  />
                </Link>
                <div className="min-w-0 space-y-1">
                  <Link
                    to={`/books/${rec.book_id}`}
                    className="text-sm font-semibold text-[#F5F7F6] hover:text-[#14DCC0] block truncate"
                  >
                    {rec.book?.title || 'Library Book'}
                  </Link>
                  <p className="text-xs text-[#94A39C]">{rec.book?.author}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-[#94A39C]">
                    <span>Borrowed: {formatDate(rec.borrow_date)}</span>
                    <span>Due: {formatDate(rec.due_date)}</span>
                    {rec.return_date && <span>Returned: {formatDate(rec.return_date)}</span>}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {rec.status === 'returned' ? (
                  <Badge variant="emerald">Returned</Badge>
                ) : rec.status === 'return_requested' ? (
                  <Badge variant="teal">Return Pending</Badge>
                ) : rec.status === 'pending' ? (
                  <Badge variant="amber">Pending Approval</Badge>
                ) : isOverdue ? (
                  <Badge variant="rose">Overdue {Math.abs(rem)}d</Badge>
                ) : (
                  <Badge variant={rem <= 3 ? 'amber' : 'emerald'}>{rem}d left</Badge>
                )}

                {rec.status === 'active' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={actionId === rec.id}
                    onClick={() => handleRenew(rec.id)}
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Renew
                  </Button>
                )}

                {(rec.status === 'active' || rec.status === 'overdue') && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={actionId === rec.id}
                    onClick={() => handleRequestReturn(rec.id)}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Return
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );

  return (
    <DashboardLayout
      title="My Library"
      subtitle="Your saved books, active loans, requests, reservations, and returned history."
    >
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer flex items-center gap-2 ${
              tab === t.key
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
            }`}
          >
            <span>{t.label}</span>
            <span className="font-mono-tech text-[11px] px-1.5 rounded bg-black/30">{t.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : tab === 'saved' ? (
        <div className="space-y-4">
          <div className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={wishSearch}
                onChange={(e) => setWishSearch(e.target.value)}
                placeholder="Search saved books..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={wishShelf}
                onChange={(e) =>
                  setWishShelf(
                    e.target.value as 'All' | 'To Read' | 'Coursework' | 'Reference' | 'Favorites'
                  )
                }
                aria-label="Filter by shelf"
                className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              >
                <option value="All">All Shelves</option>
                <option value="To Read">To Read</option>
                <option value="Coursework">Coursework</option>
                <option value="Reference">Reference</option>
                <option value="Favorites">Favorites</option>
              </select>
              <select
                value={wishPriority}
                onChange={(e) => setWishPriority(e.target.value as 'All' | 'High' | 'Medium' | 'Low')}
                aria-label="Filter by priority"
                className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              >
                <option value="All">All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
          </div>

          {filteredWishlist.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="No saved books yet"
              description="Save books from Discover to organize your reading queue."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredWishlist.map((item) => {
                const book = item.book;
                if (!book) return null;
                return (
                  <div key={item.id} className="glass-panel rounded-xl p-4 flex gap-4 items-start">
                    <Link to={`/books/${book.id}`} className="w-20 h-28 rounded-lg overflow-hidden shrink-0">
                      <BookCover
                        src={book.cover_url}
                        title={book.title}
                        author={book.author}
                        category={book.category}
                        className="w-full h-full"
                      />
                    </Link>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/books/${book.id}`} className="text-sm font-semibold hover:text-[#14DCC0] line-clamp-2">
                          {book.title}
                        </Link>
                        <button
                          onClick={() => handleRemoveWishlist(book.id)}
                          className="text-[#94A39C] hover:text-rose-400 cursor-pointer"
                          aria-label="Remove from Saved"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={book.available_copies > 0 ? 'emerald' : 'rose'}>
                          {book.available_copies > 0 ? `${book.available_copies} Available` : 'Checked Out'}
                        </Badge>
                        {item.custom_tag && <Badge variant="teal">{item.custom_tag}</Badge>}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={item.shelf || 'To Read'}
                            onChange={(e) =>
                              handleShelfChange(
                                book.id,
                                e.target.value as 'To Read' | 'Coursework' | 'Reference' | 'Favorites'
                              )
                            }
                            aria-label="Book shelf"
                            className="px-2 py-1 rounded bg-[#050807] border border-white/[0.1] text-[11px] text-[#94A39C]"
                          >
                            <option value="To Read">To Read</option>
                            <option value="Coursework">Coursework</option>
                            <option value="Reference">Reference</option>
                          </select>
                          <select
                            value={item.priority || 'Medium'}
                            onChange={(e) =>
                              handlePriorityChange(book.id, e.target.value as 'High' | 'Medium' | 'Low')
                            }
                            aria-label="Wishlist priority"
                            className="px-2 py-1 rounded bg-[#050807] border border-white/[0.1] text-[11px] text-[#94A39C]"
                          >
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleToggleFavorite(book.id, item.is_favorite)}
                            aria-label="Toggle favorite"
                            className={`p-1 rounded border cursor-pointer ${
                              item.is_favorite
                                ? 'border-[#10B981]/50 text-[#14DCC0] bg-[#10B981]/10'
                                : 'border-white/[0.08] text-[#94A39C]'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${item.is_favorite ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <Button
                          size="sm"
                          disabled={book.available_copies <= 0}
                          onClick={() => handleBorrowFromWishlist(book.id)}
                        >
                          <BookCheck className="w-3.5 h-3.5" />
                          Borrow
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'borrowed' ? (
        <div className="space-y-4">
          {dueSoonCount > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center justify-between">
              <span>
                Reminder: You have {dueSoonCount} active loan{dueSoonCount > 1 ? 's' : ''} due within 3 days or overdue.
              </span>
            </div>
          )}
          {renderBorrowList(activeBorrows, 'No currently borrowed books')}
        </div>
      ) : tab === 'requests' ? (
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#14DCC0] font-mono-tech uppercase">
              Pending Borrow Requests ({pendingBorrows.length})
            </h2>
            {renderBorrowList(pendingBorrows, 'No pending borrow requests')}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#14DCC0] font-mono-tech uppercase">
              Book Reservations ({activeReservations.length})
            </h2>
            {activeReservations.length === 0 ? (
              <p className="text-xs text-[#94A39C]">No active reservations.</p>
            ) : (
              activeReservations.map((res) => (
                <div key={res.id} className="glass-panel rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <Link to={`/books/${res.book_id}`} className="text-sm font-semibold hover:text-[#14DCC0]">
                      {res.book?.title || res.book_id}
                    </Link>
                    <p className="text-xs text-[#94A39C] mt-0.5">
                      Queue Position #{res.queue_position} • Reserved {formatDate(res.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={res.status === 'available' ? 'emerald' : 'teal'}>{res.status}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => handleCancelReservation(res.id)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-[#14DCC0] font-mono-tech uppercase">
              Request a New Book for the Library
            </h2>
            <form onSubmit={handleSubmitBookRequest} className="glass-panel rounded-xl p-5 space-y-3 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="Book Title"
                  className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                />
                <input
                  type="text"
                  value={reqAuthor}
                  onChange={(e) => setReqAuthor(e.target.value)}
                  placeholder="Author"
                  className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                />
                <input
                  type="text"
                  value={reqIsbn}
                  onChange={(e) => setReqIsbn(e.target.value)}
                  placeholder="ISBN (optional)"
                  className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                />
              </div>
              <textarea
                rows={2}
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="Why is this book helpful for your coursework or study?"
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
              <Button type="submit" size="sm" loading={submittingReq}>
                <Send className="w-3.5 h-3.5" />
                Submit Acquisition Request
              </Button>
            </form>

            {bookRequests.map((req) => (
              <div key={req.id} className="glass-panel rounded-xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#F5F7F6]">{req.title}</p>
                  <p className="text-xs text-[#94A39C]">
                    {req.author} {req.isbn ? `• ISBN: ${req.isbn}` : ''} • {formatDate(req.created_at)}
                  </p>
                </div>
                <Badge variant={req.status === 'acquired' || req.status === 'approved' ? 'emerald' : 'amber'}>
                  {req.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      ) : (
        renderBorrowList(returnedBorrows, 'No returned books yet')
      )}
    </DashboardLayout>
  );
}
