import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookCheck,
  BookmarkPlus,
  BrainCircuit,
  CheckCircle2,
  Edit3,
  GitCompareArrows,
  Heart,
  Share2,
  Star,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Navbar } from '@/components/layout/Navbar';
import { BookCover } from '@/components/books/BookCover';
import { BookCard } from '@/components/books/BookCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { bookService } from '@/services/books/bookService';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { reservationService } from '@/services/reservations/reservationService';
import { reviewService } from '@/services/reviews/reviewService';
import { wishlistService } from '@/services/wishlist/wishlistService';
import { demoStore } from '@/services/demoStore';
import { formatDate } from '@/utils/format';
import type { Book, BookReview } from '@/types';

export function BookDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [book, setBook] = useState<Book | null>(null);
  const [similar, setSimilar] = useState<Book[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [reviewSort, setReviewSort] = useState<'newest' | 'helpful' | 'highest'>('newest');
  const [inWishlist, setInWishlist] = useState(false);
  const [inCompare, setInCompare] = useState(false);
  const [loading, setLoading] = useState(true);

  const [borrowModalOpen, setBorrowModalOpen] = useState(false);
  const [borrowing, setBorrowing] = useState(false);
  const [reserving, setReserving] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [personalNote, setPersonalNote] = useState('');
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      const res = await bookService.getBookById(id);
      if (!active) return;
      if (!res.data) {
        setBook(null);
        setLoading(false);
        return;
      }
      setBook(res.data);
      setInCompare(demoStore.getCompareIds().includes(res.data.id));

      const [simRes, revRes] = await Promise.all([
        bookService.getSimilarBooks(res.data, 4),
        reviewService.getBookReviews(res.data.id, reviewSort),
      ]);

      if (!active) return;
      setSimilar(simRes.data ?? []);
      setReviews(revRes.data ?? []);

      if (user) {
        setPersonalNote(demoStore.getBookNote(user.id, res.data.id));
        const wishRes = await wishlistService.getMyWishlist(user.id);
        if (active) {
          setInWishlist((wishRes.data ?? []).some((w) => w.book_id === res.data!.id));
        }
        const myExisting = (revRes.data ?? []).find((r) => r.user_id === user.id);
        if (myExisting && active) {
          setRating(myExisting.rating);
          setComment(myExisting.comment);
        }
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, user, reviewSort]);

  const myReview = useMemo(
    () => (user ? reviews.find((r) => r.user_id === user.id) : undefined),
    [reviews, user]
  );

  const ratingDistribution = useMemo(() => {
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => r.rating === stars).length;
      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
      return { stars, count, pct };
    });
  }, [reviews]);

  const handleToggleWishlist = async () => {
    if (!user || !book) {
      navigate('/login');
      return;
    }
    if (inWishlist) {
      await wishlistService.removeFromWishlist(user.id, book.id);
      setInWishlist(false);
      toast({ type: 'info', title: 'Removed from wishlist' });
    } else {
      await wishlistService.addToWishlist(user.id, book.id);
      setInWishlist(true);
      toast({ type: 'success', title: 'Saved to wishlist' });
    }
  };

  const handleToggleCompare = () => {
    if (!book) return;
    const current = demoStore.getCompareIds();
    if (current.includes(book.id)) {
      demoStore.setCompareIds(current.filter((c) => c !== book.id));
      setInCompare(false);
      toast({ type: 'info', title: 'Removed from comparison' });
      return;
    }
    if (current.length >= 3) {
      toast({ type: 'info', title: 'Comparison limit reached', description: 'Compare up to 3 books.' });
      return;
    }
    demoStore.setCompareIds([...current, book.id]);
    setInCompare(true);
    toast({ type: 'success', title: 'Added to comparison' });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ type: 'success', title: 'Link copied', description: 'Book link copied to clipboard.' });
    } catch {
      toast({ type: 'info', title: 'Share URL', description: window.location.href });
    }
  };

  const handleConfirmBorrow = async () => {
    if (!user || !book) {
      navigate('/login');
      return;
    }
    setBorrowing(true);
    const res = await borrowingService.requestBorrow(user.id, book.id);
    setBorrowing(false);

    if (res.error) {
      toast({ type: 'error', title: 'Borrowing rejected', description: res.error });
      return;
    }

    setBorrowModalOpen(false);
    setBook((prev) => (prev ? { ...prev, available_copies: Math.max(0, prev.available_copies - 1) } : prev));
    toast({
      type: 'success',
      title: 'Book borrowed successfully',
      description: `Due date: ${formatDate(res.data?.due_date)}`,
    });
  };

  const handleReserve = async () => {
    if (!user || !book) {
      navigate('/login');
      return;
    }
    setReserving(true);
    const res = await reservationService.reserveBook(user.id, book.id);
    setReserving(false);
    if (res.error) {
      toast({ type: 'error', title: 'Reservation failed', description: res.error });
      return;
    }
    toast({
      type: 'success',
      title: 'Book reserved',
      description: `Queue position #${res.data?.queue_position ?? 1}. View in My Library → Reservations.`,
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !book) {
      navigate('/login');
      return;
    }
    if (!comment.trim()) {
      toast({ type: 'error', title: 'Review comment required' });
      return;
    }
    setSubmittingReview(true);
    const res = await reviewService.upsertReview(user.id, user.full_name, book.id, rating, comment);
    setSubmittingReview(false);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Failed to save review', description: res.error ?? undefined });
      return;
    }
    const updatedReviews = myReview
      ? reviews.map((r) => (r.id === res.data!.id ? res.data! : r))
      : [res.data, ...reviews];
    setReviews(updatedReviews);
    toast({ type: 'success', title: myReview ? 'Review updated' : 'Review published' });
  };

  const handleHelpful = async (reviewId: string) => {
    const res = await reviewService.voteHelpful(reviewId);
    if (res.data !== null) {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, helpful_votes: res.data! } : r))
      );
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!user) return;
    const res = await reviewService.deleteReview(reviewId, user.id);
    if (res.error) {
      toast({ type: 'error', title: 'Could not delete review', description: res.error });
      return;
    }
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    setComment('');
    setRating(5);
    toast({ type: 'info', title: 'Review deleted' });
  };

  const handleSaveNote = () => {
    if (!user || !book) {
      navigate('/login');
      return;
    }
    demoStore.setBookNote(user.id, book.id, personalNote);
    toast({ type: 'success', title: 'Personal note saved' });
  };

  const handleExplainBook = () => {
    if (!book) return;
    const matchedSubjects = user?.preferred_subjects?.filter((s) =>
      book.subjects.some((bs) => bs.toLowerCase().includes(s.toLowerCase()))
    );
    const reason = matchedSubjects?.length
      ? `Matches your preferred subjects (${matchedSubjects.join(', ')}) at ${book.difficulty || 'Intermediate'} level.`
      : `Covers ${book.subjects.slice(0, 3).join(', ')} in ${book.category} at ${book.difficulty || 'Intermediate'} level—ideal for building structured understanding.`;
    setAiExplanation(reason);
  };

  const body = loading ? (
    <div className="space-y-6">
      <Skeleton className="h-72 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  ) : !book ? (
    <div className="glass-panel rounded-xl p-10 text-center space-y-3">
      <h2 className="text-xl font-semibold">Book not found</h2>
      <Link to="/discover">
        <Button variant="secondary" size="sm">
          Back to Catalog
        </Button>
      </Link>
    </div>
  ) : (
    <div className="space-y-8">
      <Link
        to="/discover"
        className="inline-flex items-center gap-1.5 text-xs text-[#94A39C] hover:text-[#14DCC0] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Discover Books
      </Link>

      <div className="glass-panel rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4">
          <div className="rounded-xl overflow-hidden border border-white/[0.1] h-80 sm:h-96">
            <BookCover
              src={book.cover_url}
              title={book.title}
              author={book.author}
              category={book.category}
              className="w-full h-full"
            />
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">{book.category}</Badge>
              {book.difficulty && <Badge variant="neutral">{book.difficulty}</Badge>}
              <Badge variant={book.available_copies > 0 ? 'emerald' : 'rose'}>
                {book.available_copies > 0 ? 'Available for Borrowing' : 'Currently Checked Out'}
              </Badge>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7F6]">{book.title}</h1>
            <p className="text-sm sm:text-base text-[#94A39C]">by {book.author}</p>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-sm">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-[#10B981] fill-[#10B981]" />
                <span className="font-semibold">{book.average_rating.toFixed(1)}</span>
                <span className="text-[#94A39C]">({book.total_reviews} reviews)</span>
              </div>
              <span className="text-[#94A39C]">Published {book.published_year}</span>
              {book.isbn && <span className="font-mono-tech text-xs text-[#94A39C]">ISBN: {book.isbn}</span>}
            </div>

            <div className="pt-2">
              <h2 className="text-xs font-mono-tech uppercase tracking-wider text-[#14DCC0] mb-1.5">
                Overview
              </h2>
              <p className="text-sm text-[#F5F7F6]/90 leading-relaxed">{book.description}</p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {book.subjects.map((sub) => (
                <span
                  key={sub}
                  className="px-2.5 py-1 rounded-md bg-[#050807] border border-white/[0.08] text-xs text-[#94A39C]"
                >
                  {sub}
                </span>
              ))}
            </div>

            {/* Key Learning Outcomes & Contextual AI Explanation */}
            <div className="pt-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={handleExplainBook}>
                  <BrainCircuit className="w-3.5 h-3.5 text-[#14DCC0]" />
                  Explain why this book suits me
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowNoteBox((v) => !v)}>
                  <Edit3 className="w-3.5 h-3.5" />
                  Personal Note
                </Button>
              </div>

              {aiExplanation && (
                <div className="p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#F5F7F6]">
                  <span className="font-mono-tech text-[10px] text-[#14DCC0] uppercase block mb-1">
                    Catalog Fit Summary (Profile Match)
                  </span>
                  {aiExplanation}
                </div>
              )}

              {showNoteBox && (
                <div className="p-3 rounded-lg bg-[#050807] border border-white/[0.08] space-y-2">
                  <textarea
                    rows={2}
                    value={personalNote}
                    onChange={(e) => setPersonalNote(e.target.value)}
                    placeholder="Add personal study notes or chapter reminders for this book..."
                    className="w-full px-2.5 py-1.5 rounded bg-[#0E1714] border border-white/[0.08] text-xs text-[#F5F7F6]"
                  />
                  <Button type="button" size="sm" onClick={handleSaveNote}>
                    Save Note
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs space-y-0.5">
              <p className="text-[#94A39C]">Availability</p>
              <p className="font-mono-tech text-sm text-[#F5F7F6]">
                <span className="text-[#10B981] font-semibold">{book.available_copies}</span> of{' '}
                {book.total_copies} copies available
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {book.available_copies > 0 ? (
                <Button onClick={() => (user ? setBorrowModalOpen(true) : navigate('/login'))}>
                  <BookCheck className="w-4 h-4" />
                  Borrow Book
                </Button>
              ) : (
                <Button variant="secondary" loading={reserving} onClick={handleReserve}>
                  <BookmarkPlus className="w-4 h-4 text-[#14DCC0]" />
                  Reserve Book
                </Button>
              )}

              <Button variant="secondary" onClick={handleToggleWishlist}>
                <Heart className={`w-4 h-4 ${inWishlist ? 'text-[#14DCC0] fill-[#14DCC0]' : ''}`} />
                {inWishlist ? 'Saved' : 'Wishlist'}
              </Button>

              <Button variant="ghost" onClick={handleToggleCompare}>
                <GitCompareArrows className={`w-4 h-4 ${inCompare ? 'text-[#14DCC0]' : ''}`} />
                {inCompare ? 'Comparing' : 'Compare'}
              </Button>

              <Button variant="ghost" onClick={handleShare} aria-label="Share book">
                <Share2 className="w-4 h-4" />
              </Button>

              <Link to={`/recommendations?subject=${encodeURIComponent(book.subjects[0] || book.category)}`}>
                <Button variant="ghost">
                  <BrainCircuit className="w-4 h-4 text-[#14DCC0]" />
                  Similar via AI
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-panel rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold">Reader Ratings</h2>
            <p className="text-xs text-[#94A39C]">Verified feedback from campus readers</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-4xl font-bold font-mono-tech text-[#14DCC0]">
              {book.average_rating.toFixed(1)}
            </div>
            <div className="space-y-1">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${
                      n <= Math.round(book.average_rating)
                        ? 'text-[#10B981] fill-[#10B981]'
                        : 'text-white/15'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-[#94A39C]">{reviews.length} written reviews</p>
            </div>
          </div>

          <div className="space-y-2">
            {ratingDistribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-2 text-xs">
                <span className="w-8 font-mono-tech text-[#94A39C]">{row.stars}★</span>
                <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full bg-[#10B981]" style={{ width: `${row.pct}%` }} />
                </div>
                <span className="w-8 text-right font-mono-tech text-[#94A39C]">{row.count}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmitReview} className="pt-4 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F5F7F6]">
                {myReview ? 'Edit Your Review' : 'Write a Review'}
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-0.5 cursor-pointer"
                    aria-label={`Rate ${n} stars`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        n <= rating ? 'text-[#10B981] fill-[#10B981]' : 'text-white/20'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={user ? 'Share what you learned from this book...' : 'Sign in to write a review'}
              disabled={!user}
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6] placeholder-[#94A39C]/60 focus:outline-none focus:border-[#10B981]"
            />
            <Button type="submit" size="sm" loading={submittingReview} disabled={!user}>
              <Edit3 className="w-3.5 h-3.5" />
              {myReview ? 'Update Review' : 'Post Review'}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 glass-panel rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Reader Reviews</h2>
            <select
              value={reviewSort}
              onChange={(e) => setReviewSort(e.target.value as 'newest' | 'helpful' | 'highest')}
              aria-label="Sort reviews"
              className="px-2.5 py-1.5 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
            >
              <option value="newest">Newest First</option>
              <option value="helpful">Most Helpful</option>
              <option value="highest">Highest Rated</option>
            </select>
          </div>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#94A39C]">No reviews yet. Be the first to review this book.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl bg-[#050807]/70 border border-white/[0.06] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#F5F7F6]">
                        {rev.user_name || 'Student'}
                      </span>
                      <span className="text-[11px] text-[#94A39C]">{formatDate(rev.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="emerald">{rev.rating} ★</Badge>
                      {user?.id === rev.user_id && (
                        <button
                          onClick={() => handleDeleteReview(rev.id)}
                          className="text-[#94A39C] hover:text-rose-400 cursor-pointer"
                          aria-label="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#F5F7F6]/90 leading-relaxed">{rev.comment}</p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleHelpful(rev.id)}
                      className="inline-flex items-center gap-1.5 text-[11px] text-[#94A39C] hover:text-[#14DCC0] cursor-pointer"
                    >
                      <ThumbsUp className="w-3 h-3" />
                      Helpful ({rev.helpful_votes ?? 0})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Related Books</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similar.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}

      <Modal
        open={borrowModalOpen}
        onClose={() => setBorrowModalOpen(false)}
        title="Confirm Book Borrowing"
        description="Standard university loan period is 14 days."
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-[#050807] border border-white/[0.08] space-y-1">
            <p className="text-sm font-semibold text-[#F5F7F6]">{book.title}</p>
            <p className="text-xs text-[#94A39C]">{book.author}</p>
            <p className="text-xs text-[#14DCC0] pt-1">
              Available copies: {book.available_copies} / {book.total_copies}
            </p>
          </div>
          <div className="flex items-start gap-2 text-xs text-[#94A39C]">
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
            <span>Inventory is validated and reserved atomically on the server.</span>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setBorrowModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={borrowing} onClick={handleConfirmBorrow}>
              Confirm Borrow
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );

  if (user) return <DashboardLayout>{body}</DashboardLayout>;

  return (
    <div className="min-h-screen bg-[#050807] text-[#F5F7F6]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">{body}</main>
    </div>
  );
}
