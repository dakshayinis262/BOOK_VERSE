import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookCheck, Heart, Search, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { BookCover } from '@/components/books/BookCover';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { BookGridSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { wishlistService } from '@/services/wishlist/wishlistService';
import type { WishlistItem } from '@/types';

export function WishlistPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState<WishlistItem[]>([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'rating'>('recent');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    wishlistService.getMyWishlist(user.id).then((res) => {
      setItems(res.data ?? []);
      setLoading(false);
    });
  }, [user]);

  const filtered = useMemo(() => {
    let list = [...items];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.book?.title.toLowerCase().includes(q) ||
          i.book?.author.toLowerCase().includes(q) ||
          i.book?.category.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'title') {
      list.sort((a, b) => (a.book?.title || '').localeCompare(b.book?.title || ''));
    } else if (sortBy === 'rating') {
      list.sort((a, b) => (b.book?.average_rating ?? 0) - (a.book?.average_rating ?? 0));
    } else {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return list;
  }, [items, search, sortBy]);

  const handleRemove = async (bookId: string) => {
    if (!user) return;
    await wishlistService.removeFromWishlist(user.id, bookId);
    setItems((prev) => prev.filter((i) => i.book_id !== bookId));
    toast({ type: 'info', title: 'Removed from wishlist' });
  };

  const handleBorrow = async (bookId: string) => {
    if (!user) return;
    const res = await borrowingService.requestBorrow(user.id, bookId);
    if (res.error) {
      toast({ type: 'error', title: 'Cannot borrow', description: res.error });
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.book_id === bookId && i.book
          ? { ...i, book: { ...i.book, available_copies: Math.max(0, i.book.available_copies - 1) } }
          : i
      )
    );
    toast({ type: 'success', title: 'Book borrowed successfully' });
  };

  return (
    <DashboardLayout
      title="My Wishlist"
      subtitle="Save books for upcoming courses and borrow them when copies are ready."
    >
      <div className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved books..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/60 focus:outline-none focus:border-[#10B981]"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'rating')}
          className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
        >
          <option value="recent">Recently Saved</option>
          <option value="title">Title (A–Z)</option>
          <option value="rating">Highest Rated</option>
        </select>
      </div>

      {loading ? (
        <BookGridSkeleton count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Explore the catalog and tap the heart icon on any book to save it for later."
          action={
            <Link to="/discover">
              <Button size="sm">Discover Books</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const book = item.book;
            if (!book) return null;
            return (
              <div
                key={item.id}
                className="glass-panel rounded-xl p-4 flex gap-4 items-start border border-white/[0.08]"
              >
                <Link to={`/books/${book.id}`} className="w-24 h-32 rounded-lg overflow-hidden shrink-0">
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
                    <Link
                      to={`/books/${book.id}`}
                      className="text-sm font-semibold text-[#F5F7F6] hover:text-[#14DCC0] line-clamp-2"
                    >
                      {book.title}
                    </Link>
                    <button
                      onClick={() => handleRemove(book.id)}
                      className="text-[#94A39C] hover:text-rose-400 p-1 cursor-pointer"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#94A39C]">{book.author}</p>
                  <Badge variant={book.available_copies > 0 ? 'emerald' : 'rose'}>
                    {book.available_copies > 0 ? `${book.available_copies} Available` : 'Checked Out'}
                  </Badge>
                  <div className="pt-1">
                    <Button
                      size="sm"
                      disabled={book.available_copies <= 0}
                      onClick={() => handleBorrow(book.id)}
                    >
                      <BookCheck className="w-3.5 h-3.5" />
                      Borrow Directly
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
