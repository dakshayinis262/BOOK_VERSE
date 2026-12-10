import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  ChevronDown,
  FolderOpen,
  GitCompareArrows,
  GraduationCap,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Navbar } from '@/components/layout/Navbar';
import { BookCard } from '@/components/books/BookCard';
import { BookGridSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { bookService } from '@/services/books/bookService';
import { wishlistService } from '@/services/wishlist/wishlistService';
import { collectionService } from '@/services/collections/collectionService';
import { demoStore } from '@/services/demoStore';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Book, BookCollection } from '@/types';

const PAGE_SIZE = 12;
type DiscoverTab = 'explore' | 'categories' | 'for-you' | 'learning-paths' | 'collections';

export function DiscoverBooksPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as DiscoverTab) || 'explore';
  const [activeTab, setActiveTab] = useState<DiscoverTab>(initialTab);

  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchInput);
  const [category, setCategory] = useState(searchParams.get('category') ?? 'All');
  const [availability, setAvailability] = useState<'all' | 'available' | 'unavailable'>('all');
  const [difficulty, setDifficulty] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'popular' | 'trending' | 'rating' | 'newest' | 'title'>(
    (searchParams.get('sort') as 'popular' | 'trending' | 'rating' | 'newest' | 'title') || 'trending'
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mood, setMood] = useState<'All' | 'Deep Focus' | 'Practical Skills' | 'Big Picture' | 'Creative Escape'>('All');
  const [authorFilter, setAuthorFilter] = useState('');
  const [page, setPage] = useState(1);

  const [books, setBooks] = useState<Book[]>([]);
  const [collections, setCollections] = useState<BookCollection[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [compareIds, setCompareIds] = useState<string[]>(() => demoStore.getCompareIds());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as DiscoverTab | null;
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [booksRes, colRes] = await Promise.all([
        bookService.listBooks({
          search: debouncedSearch,
          category,
          availability,
          difficulty,
          minRating,
          sortBy,
        }),
        collectionService.listCollections(),
      ]);
      if (!active) return;
      setBooks(booksRes.data ?? []);
      setCollections(colRes.data ?? []);
      setPage(1);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, availability, difficulty, minRating, sortBy]);

  useEffect(() => {
    if (!user) return;
    wishlistService.getMyWishlist(user.id).then((res) => {
      setWishlistIds(new Set((res.data ?? []).map((w) => w.book_id)));
    });
  }, [user]);

  const handleToggleWishlist = async (bookId: string) => {
    if (!user) {
      toast({ type: 'info', title: 'Sign in required', description: 'Please sign in to save books to your wishlist.' });
      return;
    }
    if (wishlistIds.has(bookId)) {
      await wishlistService.removeFromWishlist(user.id, bookId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(bookId);
        return next;
      });
      toast({ type: 'info', title: 'Removed from Saved' });
    } else {
      await wishlistService.addToWishlist(user.id, bookId);
      setWishlistIds((prev) => new Set(prev).add(bookId));
      toast({ type: 'success', title: 'Saved to My Library' });
    }
  };

  const handleToggleCompare = (bookId: string) => {
    if (compareIds.includes(bookId)) {
      const next = compareIds.filter((id) => id !== bookId);
      setCompareIds(next);
      demoStore.setCompareIds(next);
      return;
    }
    if (compareIds.length >= 3) {
      toast({ type: 'info', title: 'Comparison limit reached', description: 'You can compare up to 3 books.' });
      return;
    }
    const next = [...compareIds, bookId];
    setCompareIds(next);
    demoStore.setCompareIds(next);
    toast({ type: 'success', title: 'Added to comparison', description: `${next.length}/3 selected.` });
  };

  const filteredByMoodAndAuthor = useMemo(() => {
    return books.filter((b) => {
      const matchAuthor =
        !authorFilter.trim() || b.author.toLowerCase().includes(authorFilter.trim().toLowerCase());
      if (!matchAuthor) return false;
      if (mood === 'All') return true;
      if (mood === 'Deep Focus') return b.difficulty === 'Advanced' || b.category === 'Mathematics' || b.category === 'Computer Science';
      if (mood === 'Practical Skills') return b.category === 'Programming' || b.category === 'Machine Learning' || b.category === 'Engineering';
      if (mood === 'Big Picture') return b.category === 'Science' || b.category === 'Artificial Intelligence' || b.category === 'Business';
      if (mood === 'Creative Escape') return b.category === 'Fiction' || b.category === 'Psychology';
      return true;
    });
  }, [books, mood, authorFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredByMoodAndAuthor.length / PAGE_SIZE));
  const paginated = useMemo(
    () => filteredByMoodAndAuthor.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredByMoodAndAuthor, page]
  );

  const rankedCategories = useMemo(() => {
    const favs = new Set(user?.favorite_categories || []);
    return [...BOOK_CATEGORIES].sort((a, b) => Number(favs.has(b)) - Number(favs.has(a)));
  }, [user]);

  const recentSearches = useMemo(() => demoStore.getRecentSearches(), []);

  const personalizedBooks = useMemo(() => {
    if (!user?.favorite_categories?.length) return books.slice(0, 8);
    const favs = new Set(user.favorite_categories);
    const matched = books.filter((b) => favs.has(b.category));
    return (matched.length > 0 ? matched : books).slice(0, 8);
  }, [books, user]);

  const activeChips = useMemo(() => {
    const chips: { label: string; clear: () => void }[] = [];
    if (category !== 'All') chips.push({ label: `Category: ${category}`, clear: () => setCategory('All') });
    if (difficulty !== 'All') chips.push({ label: `Level: ${difficulty}`, clear: () => setDifficulty('All') });
    if (availability !== 'all') chips.push({ label: `Status: ${availability}`, clear: () => setAvailability('all') });
    if (minRating > 0) chips.push({ label: `Rating: ${minRating}+ ★`, clear: () => setMinRating(0) });
    return chips;
  }, [category, difficulty, availability, minRating]);

  const tabs: { key: DiscoverTab; label: string }[] = [
    { key: 'explore', label: 'Explore' },
    { key: 'categories', label: 'Categories' },
    { key: 'for-you', label: 'For You' },
    { key: 'learning-paths', label: 'Learning Paths' },
    { key: 'collections', label: 'Collections' },
  ];

  const switchTab = (t: DiscoverTab) => {
    setActiveTab(t);
    setSearchParams((prev) => {
      if (t === 'explore') prev.delete('tab');
      else prev.set('tab', t);
      return prev;
    });
  };

  const content = (
    <div className="space-y-6">
      {/* Secondary Tabs + Contextual Compare */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => switchTab(t.key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                activeTab === t.key
                  ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                  : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {compareIds.length > 0 && (
          <Link to="/compare">
            <Button size="sm" variant="secondary">
              <GitCompareArrows className="w-3.5 h-3.5 text-[#14DCC0]" />
              Compare ({compareIds.length}/3)
            </Button>
          </Link>
        )}
      </div>

      {/* TAB 1: Explore */}
      {activeTab === 'explore' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search title, author, ISBN, or subject..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/60 focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Category"
                  className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
                >
                  <option value="All">All Categories</option>
                  {BOOK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'popular' | 'trending' | 'rating' | 'newest' | 'title')
                  }
                  aria-label="Sort by"
                  className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
                >
                  <option value="trending">Trending</option>
                  <option value="popular">Popular</option>
                  <option value="rating">Highest Rated</option>
                  <option value="newest">Recently Added</option>
                  <option value="title">Title (A–Z)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => setShowAdvanced((v) => !v)}
                  aria-expanded={showAdvanced}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#10B981]" />
                  Filters
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                </Button>
              </div>
            </div>

            {!searchInput && recentSearches.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#94A39C]">
                <span>Recent:</span>
                {recentSearches.slice(0, 4).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchInput(term)}
                    className="px-2 py-0.5 rounded bg-[#050807] border border-white/[0.08] hover:text-[#14DCC0] cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}

            {/* Progressive Disclosure: Collapsed by default */}
            {showAdvanced && (
              <div className="space-y-3 pt-3 border-t border-white/[0.08]">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as 'All' | 'Beginner' | 'Intermediate' | 'Advanced')
                    }
                    aria-label="Difficulty"
                    className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                  >
                    <option value="All">All Difficulty Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>

                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as 'all' | 'available' | 'unavailable')}
                    aria-label="Availability"
                    className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                  >
                    <option value="all">Any Availability</option>
                    <option value="available">Available Now</option>
                    <option value="unavailable">Checked Out (Reservable)</option>
                  </select>

                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    aria-label="Minimum rating"
                    className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                  >
                    <option value={0}>Any Rating</option>
                    <option value={4}>4.0+ Stars</option>
                    <option value={4.5}>4.5+ Stars</option>
                    <option value={4.8}>4.8+ Stars</option>
                  </select>

                  <input
                    type="text"
                    value={authorFilter}
                    onChange={(e) => setAuthorFilter(e.target.value)}
                    placeholder="Filter by author..."
                    className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#94A39C]">Mood:</span>
                  {(['All', 'Deep Focus', 'Practical Skills', 'Big Picture', 'Creative Escape'] as const).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMood(m)}
                        className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                          mood === m
                            ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                            : 'bg-[#050807] border-white/[0.08] text-[#94A39C]'
                        }`}
                      >
                        {m}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeChips.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={chip.clear}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#10B981]/10 border border-[#10B981]/25 text-[11px] text-[#14DCC0] cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <BookGridSkeleton count={8} />
          ) : paginated.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No books match your search"
              description="Try adjusting your keywords or clearing active filters."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {paginated.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    inWishlist={wishlistIds.has(book.id)}
                    onToggleWishlist={user ? handleToggleWishlist : undefined}
                    inCompare={compareIds.includes(book.id)}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-mono-tech text-[#94A39C] px-3">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: Categories */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rankedCategories.map((cat) => {
            const catBooks = books.filter((b) => b.category === cat);
            const avail = catBooks.reduce((s, b) => s + b.available_copies, 0);
            const isPreferred = user?.favorite_categories?.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  switchTab('explore');
                }}
                className="glass-panel-hover rounded-xl p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center">
                    <FolderOpen className="w-5 h-5 text-[#14DCC0]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#F5F7F6]">{cat}</p>
                      {isPreferred && <Badge variant="emerald">Preferred</Badge>}
                    </div>
                    <p className="text-xs text-[#94A39C]">
                      {catBooks.length} titles • {avail} available
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#10B981]" />
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 3: For You (AI Recommendations CTA + Personalized Grid) */}
      {activeTab === 'for-you' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#10B981]/25">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-[#14DCC0]" />
                <h2 className="text-base font-semibold">AI Recommendation Studio</h2>
              </div>
              <p className="text-xs text-[#94A39C]">
                Customize your subjects, skills, difficulty, and goals for tailored Gemini recommendations.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link to="/recommendations">
                  <Button size="sm">Suggest My Next Book</Button>
                </Link>
                <Link to="/recommendations?subject=Career">
                  <Button variant="secondary" size="sm">Career Recommendations</Button>
                </Link>
                <Link to="/learning-paths">
                  <Button variant="ghost" size="sm">Beginner Sequence</Button>
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {personalizedBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                inWishlist={wishlistIds.has(book.id)}
                onToggleWishlist={user ? handleToggleWishlist : undefined}
                inCompare={compareIds.includes(book.id)}
                onToggleCompare={handleToggleCompare}
              />
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Learning Paths */}
      {activeTab === 'learning-paths' && (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center mx-auto">
            <GraduationCap className="w-6 h-6 text-[#14DCC0]" />
          </div>
          <h2 className="text-xl font-semibold">Structured Learning Pathways</h2>
          <p className="text-sm text-[#94A39C] max-w-lg mx-auto">
            Create step-by-step book sequences for Python, AI, Machine Learning, or Business and track
            completed milestones.
          </p>
          <Link to="/learning-paths" className="inline-block">
            <Button>
              Open Learning Paths
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      )}

      {/* TAB 5: Collections */}
      {activeTab === 'collections' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link to="/collections">
              <Button variant="secondary" size="sm">
                Manage Saved Collections
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {collections.map((col) => (
              <Link
                key={col.id}
                to="/collections"
                className="glass-panel-hover rounded-xl p-5 space-y-2.5 block"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="teal">
                    <Layers className="w-3 h-3" />
                    {col.tag}
                  </Badge>
                  {col.course_code && <Badge variant="emerald">{col.course_code}</Badge>}
                </div>
                <h3 className="text-base font-semibold text-[#F5F7F6]">{col.title}</h3>
                <p className="text-xs text-[#94A39C]">{col.description}</p>
                <p className="text-[11px] font-mono-tech text-[#14DCC0] pt-1">
                  {col.book_ids.length} books • Curated by {col.created_by}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout
        title="Discover"
        subtitle="Explore the catalog, browse categories, follow learning paths, and discover with AI."
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#050807] text-[#F5F7F6]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Discover</h1>
          <p className="text-sm text-[#94A39C] mt-1">
            Browse curated academic & general volumes. Sign in to borrow, reserve, or save.
          </p>
        </div>
        {content}
      </main>
    </div>
  );
}
