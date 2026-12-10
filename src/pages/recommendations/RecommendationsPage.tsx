import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookCheck,
  BrainCircuit,
  Heart,
  RefreshCw,
  Sparkles,
  ExternalLink,
  Info,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Navbar } from '@/components/layout/Navbar';
import { BookCover } from '@/components/books/BookCover';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { bookService } from '@/services/books/bookService';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { recommendationService } from '@/services/recommendations/recommendationService';
import { wishlistService } from '@/services/wishlist/wishlistService';
import type { AIRecommendation, Book, RecommendationMode } from '@/types';

const MODES: RecommendationMode[] = [
  'Personalized',
  'Academic',
  'Career Growth',
  'Beginner Learning',
  'Advanced Learning',
  'Self Improvement',
  'Explore Something New',
];

export function RecommendationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<RecommendationMode>('Personalized');
  const [subjects, setSubjects] = useState(
    searchParams.get('subject') || (user?.preferred_subjects || ['Machine Learning', 'Algorithms']).join(', ')
  );
  const [interests, setInterests] = useState((user?.reading_interests || ['Artificial Intelligence']).join(', '));
  const [skills, setSkills] = useState('Python basics, introductory calculus');
  const [goals, setGoals] = useState('I want to learn machine learning from beginner level.');
  const [objectives, setObjectives] = useState('Build strong intuition and practical project skills');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Any'>('Any');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    user?.favorite_categories?.length ? user.favorite_categories : ['Machine Learning', 'Artificial Intelligence']
  );

  const [catalogBooks, setCatalogBooks] = useState<Book[]>([]);
  const [results, setResults] = useState<AIRecommendation[]>([]);
  const [usedGemini, setUsedGemini] = useState<boolean | null>(null);
  const [fallbackNote, setFallbackNote] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    bookService.listBooks({}).then((res) => {
      setCatalogBooks(res.data ?? []);
    });
  }, []);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const runRecommendation = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setGenerating(true);
    const res = await recommendationService.generateRecommendations(
      {
        mode,
        subjects: subjects
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        interests: interests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        skills,
        goals,
        difficulty,
        categories: selectedCategories,
        objectives,
      },
      catalogBooks
    );
    setGenerating(false);

    if (res.data) {
      setResults(res.data.recommendations);
      setUsedGemini(res.data.usedGemini);
      setFallbackNote(res.data.fallbackReason ?? null);
    }
  };

  const handleSave = async (rec: AIRecommendation) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!rec.book_id) {
      toast({ type: 'info', title: 'External suggestion', description: 'Only catalog books can be saved to wishlist.' });
      return;
    }
    await wishlistService.addToWishlist(user.id, rec.book_id);
    setResults((prev) => prev.map((r) => (r.id === rec.id ? { ...r, saved: true } : r)));
    toast({ type: 'success', title: 'Saved to wishlist' });
  };

  const handleBorrow = async (rec: AIRecommendation) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!rec.book_id) return;
    const res = await borrowingService.requestBorrow(user.id, rec.book_id);
    if (res.error) {
      toast({ type: 'error', title: 'Borrow failed', description: res.error });
      return;
    }
    setResults((prev) =>
      prev.map((r) =>
        r.id === rec.id && typeof r.available_copies === 'number'
          ? { ...r, available_copies: Math.max(0, r.available_copies - 1) }
          : r
      )
    );
    toast({ type: 'success', title: 'Book borrowed successfully' });
  };

  const handleFeedback = (recId: string, vote: 'up' | 'down') => {
    setResults((prev) => prev.map((r) => (r.id === recId ? { ...r, feedback: vote } : r)));
    toast({ type: 'info', title: 'Feedback recorded', description: 'Thanks for tuning your recommendations.' });
  };

  const content = (
    <div className="space-y-6">
      {/* Mode Selector */}
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              mode === m
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={runRecommendation} className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Academic Subjects</label>
            <input
              type="text"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
              placeholder="Machine Learning, Linear Algebra, Algorithms"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Personal Interests</label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="AI Safety, Distributed Systems, Science Fiction"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Current Skills</label>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Python, basic statistics"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Preferred Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced' | 'Any')}
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            >
              <option value="Any">Any Difficulty</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Reading Goal Prompt</label>
            <textarea
              rows={2}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="e.g., I want to learn machine learning from beginner level."
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Learning Objectives</label>
            <textarea
              rows={2}
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              placeholder="What outcomes do you want to achieve?"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-2">Preferred Categories</label>
          <div className="flex flex-wrap gap-2">
            {BOOK_CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                      : 'bg-[#050807] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
          <p className="text-xs text-[#94A39C]">
            Calls secure backend Gemini Edge Function when configured, with deterministic catalog fallback.
          </p>
          <Button type="submit" loading={generating}>
            <Sparkles className="w-4 h-4" />
            {results.length > 0 ? 'Refresh Recommendations' : 'Generate Recommendations'}
          </Button>
        </div>
      </form>

      {/* Engine Status Banner */}
      {usedGemini !== null && (
        <div className="glass-panel rounded-xl px-4 py-3 flex items-center justify-between gap-3 border border-white/[0.08]">
          <div className="flex items-center gap-2.5 text-xs">
            <Info className="w-4 h-4 text-[#14DCC0] shrink-0" />
            <span className="text-[#F5F7F6]">
              {usedGemini
                ? 'Generated via secure Gemini AI Edge Function and verified against library catalog.'
                : fallbackNote || 'Generated via local catalog subject & interest matching.'}
            </span>
          </div>
          <Badge variant={usedGemini ? 'emerald' : 'amber'}>
            {usedGemini ? 'Gemini AI Active' : 'Catalog Fallback'}
          </Badge>
        </div>
      )}

      {/* Results */}
      {generating ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-[#14DCC0]" />
              Recommended Books ({results.length})
            </h2>
            <Button variant="secondary" size="sm" onClick={() => runRecommendation()}>
              <RefreshCw className="w-3.5 h-3.5" />
              Generate Another Set
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {results.map((rec) => (
              <div
                key={rec.id}
                className="glass-panel rounded-xl p-5 flex flex-col sm:flex-row gap-4 border border-white/[0.08]"
              >
                <div className="w-full sm:w-28 h-40 rounded-lg overflow-hidden shrink-0">
                  <BookCover
                    src={rec.cover_url}
                    title={rec.title}
                    author={rec.author}
                    category={rec.relevant_subjects[0]}
                    className="w-full h-full"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="teal">{rec.difficulty_level}</Badge>
                      <Badge variant={rec.in_catalog ? 'emerald' : 'amber'}>
                        {rec.in_catalog
                          ? `${rec.available_copies ?? 0} Available`
                          : 'External Suggestion (Not in Catalog)'}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-[#F5F7F6] leading-snug">{rec.title}</h3>
                    <p className="text-xs text-[#94A39C]">by {rec.author}</p>
                    <p className="text-xs text-[#F5F7F6]/90 leading-relaxed pt-1">{rec.reason}</p>

                    {rec.learning_benefits.length > 0 && (
                      <ul className="text-[11px] text-[#94A39C] list-disc list-inside pt-1 space-y-0.5">
                        {rec.learning_benefits.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    )}

                    {rec.similar_titles.length > 0 && (
                      <p className="text-[11px] text-[#94A39C] pt-1">
                        <span className="text-[#14DCC0]">Similar:</span> {rec.similar_titles.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
                    {rec.in_catalog && rec.book_id && (
                      <>
                        <Button
                          size="sm"
                          disabled={(rec.available_copies ?? 0) <= 0}
                          onClick={() => handleBorrow(rec)}
                        >
                          <BookCheck className="w-3.5 h-3.5" />
                          Borrow
                        </Button>
                        <Link to={`/books/${rec.book_id}`}>
                          <Button variant="secondary" size="sm">
                            <ExternalLink className="w-3.5 h-3.5" />
                            View Book
                          </Button>
                        </Link>
                        <Button variant="ghost" size="sm" onClick={() => handleSave(rec)}>
                          <Heart
                            className={`w-3.5 h-3.5 ${rec.saved ? 'text-[#14DCC0] fill-[#14DCC0]' : ''}`}
                          />
                          {rec.saved ? 'Saved' : 'Save'}
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleFeedback(rec.id, 'up')}
                          aria-label="Helpful recommendation"
                          className={`p-1.5 rounded-md border text-xs cursor-pointer ${
                            rec.feedback === 'up'
                              ? 'border-[#10B981]/50 text-[#10B981] bg-[#10B981]/10'
                              : 'border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback(rec.id, 'down')}
                          aria-label="Not relevant recommendation"
                          className={`p-1.5 rounded-md border text-xs cursor-pointer ${
                            rec.feedback === 'down'
                              ? 'border-rose-500/50 text-rose-400 bg-rose-500/10'
                              : 'border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout
        title="AI Book Recommendations"
        subtitle="Personalized learning paths powered by Gemini AI and verified library holdings."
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
          <h1 className="text-3xl font-bold">AI Book Recommendations</h1>
          <p className="text-sm text-[#94A39C] mt-1">
            Specify your subjects and learning goals to get tailored catalog matches.
          </p>
        </div>
        {content}
      </main>
    </div>
  );
}
