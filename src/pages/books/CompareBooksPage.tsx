import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Star, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Navbar } from '@/components/layout/Navbar';
import { BookCover } from '@/components/books/BookCover';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { bookService } from '@/services/books/bookService';
import { demoStore } from '@/services/demoStore';
import type { Book } from '@/types';

export function CompareBooksPage() {
  const { user } = useAuth();
  const [compareIds, setCompareIds] = useState<string[]>(() => demoStore.getCompareIds());
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookService.listBooks({}).then((res) => {
      setAllBooks(res.data ?? []);
      setLoading(false);
    });
  }, []);

  const selected = compareIds
    .map((id) => allBooks.find((b) => b.id === id))
    .filter((b): b is Book => Boolean(b));

  const removeBook = (id: string) => {
    const next = compareIds.filter((c) => c !== id);
    setCompareIds(next);
    demoStore.setCompareIds(next);
  };

  const addBook = (id: string) => {
    if (!id || compareIds.includes(id) || compareIds.length >= 3) return;
    const next = [...compareIds, id];
    setCompareIds(next);
    demoStore.setCompareIds(next);
  };

  const body = (
    <div className="space-y-6">
      <div className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#94A39C]">
          Select up to 3 books from Discover Books or add one below to compare side-by-side.
        </p>
        <select
          value=""
          onChange={(e) => addBook(e.target.value)}
          disabled={compareIds.length >= 3}
          aria-label="Add book to comparison"
          className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
        >
          <option value="">
            {compareIds.length >= 3 ? 'Maximum 3 books selected' : '+ Add a book to compare'}
          </option>
          {allBooks
            .filter((b) => !compareIds.includes(b.id))
            .map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
        </select>
      </div>

      {!loading && selected.length === 0 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No books selected for comparison"
          description="Tap the compare icon on any book card in Discover Books to compare topics, difficulty, ratings, and availability."
          action={
            <Link to="/discover">
              <Button size="sm">Browse Catalog</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {selected.map((book) => (
            <div key={book.id} className="glass-panel rounded-xl p-5 flex flex-col gap-4 relative">
              <button
                onClick={() => removeBook(book.id)}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/[0.05] text-[#94A39C] hover:text-rose-400 cursor-pointer"
                aria-label={`Remove ${book.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="h-44 rounded-lg overflow-hidden">
                <BookCover
                  src={book.cover_url}
                  title={book.title}
                  author={book.author}
                  category={book.category}
                  className="w-full h-full"
                />
              </div>

              <div>
                <Link to={`/books/${book.id}`} className="text-base font-semibold hover:text-[#14DCC0]">
                  {book.title}
                </Link>
                <p className="text-xs text-[#94A39C] mt-0.5">{book.author}</p>
              </div>

              <div className="space-y-2.5 text-xs border-t border-white/[0.08] pt-3">
                <div className="flex justify-between">
                  <span className="text-[#94A39C]">Category</span>
                  <span className="text-[#F5F7F6] font-medium">{book.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A39C]">Difficulty</span>
                  <Badge variant="teal">{book.difficulty || 'Intermediate'}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A39C]">Rating</span>
                  <span className="flex items-center gap-1 text-[#F5F7F6]">
                    <Star className="w-3.5 h-3.5 text-[#10B981] fill-[#10B981]" />
                    {book.average_rating.toFixed(1)} ({book.total_reviews})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A39C]">Availability</span>
                  <Badge variant={book.available_copies > 0 ? 'emerald' : 'rose'}>
                    {book.available_copies} / {book.total_copies} copies
                  </Badge>
                </div>
                <div>
                  <span className="text-[#94A39C] block mb-1">Key Topics</span>
                  <div className="flex flex-wrap gap-1">
                    {book.subjects.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded bg-[#050807] border border-white/[0.08] text-[11px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[#94A39C] block mb-1">Overview</span>
                  <p className="text-[#F5F7F6]/85 leading-relaxed">{book.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout
        title="Compare Books"
        subtitle="Evaluate topic coverage, difficulty level, ratings, and shelf availability side-by-side."
      >
        {body}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#050807] text-[#F5F7F6]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <h1 className="text-3xl font-bold">Compare Books</h1>
        {body}
      </main>
    </div>
  );
}
