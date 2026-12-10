import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Compass,
  Cpu,
  GraduationCap,
  Layers,
  Library,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { BookCover } from '@/components/books/BookCover';
import { BOOK_CATEGORIES, SEED_BOOKS } from '@/data/seedBooks';

const FEATURED_BOOKS = SEED_BOOKS.slice(0, 4);
const TOTAL_COPIES = SEED_BOOKS.reduce((s, b) => s + b.total_copies, 0);

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Set Your Academic Focus',
    description: 'Choose your department, current subjects, skill level, and reading goals.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Get Intelligent Matches',
    description: 'Our AI engine matches your profile against verified campus library holdings.',
    icon: BrainCircuit,
  },
  {
    step: '03',
    title: 'Borrow, Learn & Track',
    description: 'Reserve unavailable books, follow learning paths, and track your reading progress.',
    icon: Layers,
  },
];

const FAQS = [
  {
    q: 'How does BookVerse generate AI recommendations?',
    a: 'When connected to Supabase, BookVerse calls a secure Edge Function that runs Gemini server-side and validates suggestions against your catalog. If Gemini is unavailable, it transparently uses deterministic subject matching.',
  },
  {
    q: 'Can students reserve books that are currently checked out?',
    a: 'Yes. When available copies reach zero, students can join a reservation queue, view their queue position, and cancel anytime.',
  },
  {
    q: 'How does BookVerse prevent negative inventory or duplicate loans?',
    a: 'Borrowing and return operations execute inside atomic PostgreSQL RPC functions with row-level locking.',
  },
  {
    q: 'Can students assign themselves admin access?',
    a: 'No. New accounts default to the student role, and admin privileges are verified server-side via Supabase profiles and Row Level Security.',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#050807] text-[#F5F7F6] relative overflow-hidden">
      <div className="fixed inset-0 tech-grid pointer-events-none opacity-80" />
      <div className="fixed top-[-180px] left-1/2 -translate-x-1/2 w-[900px] h-[440px] rounded-full bg-[#10B981]/[0.09] blur-[130px] pointer-events-none" />

      <Navbar />

      <main className="relative z-10">
        {/* 1. Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl mx-auto text-center"
          >
            <Badge variant="emerald" className="mb-6 px-3 py-1">
              <Sparkles className="w-3 h-3" />
              Intelligent Library SaaS
            </Badge>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
              Your next great read{' '}
              <span className="bg-gradient-to-r from-[#10B981] via-[#14DCC0] to-[#10B981] bg-clip-text text-transparent">
                starts with intelligence.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#94A39C] max-w-2xl mx-auto leading-relaxed">
              Discover books tailored to your interests, explore new knowledge, and manage your reading
              journey with intelligent recommendations.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/discover">
                <Button size="lg">
                  Explore Library
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/recommendations">
                <Button variant="secondary" size="lg">
                  <BrainCircuit className="w-4 h-4 text-[#14DCC0]" />
                  Discover With AI
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Visual Showcase: Book covers, AI recommendations, Reading dashboard, Learning collections */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-14 lg:mt-16 max-w-6xl mx-auto"
          >
            <div className="glass-panel rounded-2xl border border-white/[0.1] emerald-glow overflow-hidden shadow-2xl">
              <div className="px-4 py-3 border-b border-white/[0.08] bg-[#0A100E]/90 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/60" />
                  <span className="ml-3 font-mono-tech text-[11px] text-[#94A39C]">
                    bookverse.app / home
                  </span>
                </div>
                <Badge variant="teal">5-Tab Student Workspace</Badge>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 bg-[#050807]/85">
                <div className="hidden lg:block lg:col-span-3 border-r border-white/[0.08] p-5 bg-[#0A100E]/60 space-y-5">
                  <div className="space-y-1">
                    <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#94A39C] mb-2">
                      Simple Navigation
                    </p>
                    {['Home', 'Discover', 'My Library', 'Reading Activity', 'Account'].map((item, i) => (
                      <div
                        key={item}
                        className={`px-3 py-2 rounded-lg text-xs font-medium ${
                          i === 1
                            ? 'bg-[#10B981]/15 text-[#14DCC0] border border-[#10B981]/25'
                            : 'text-[#94A39C]'
                        }`}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0E1714] border border-white/[0.08]">
                    <p className="text-[11px] text-[#94A39C]">Learning Collection</p>
                    <p className="text-sm font-semibold text-[#F5F7F6] mt-0.5">AI & ML Foundations</p>
                    <p className="text-[11px] text-[#14DCC0] mt-1">CS-401 Curated List</p>
                  </div>
                </div>

                <div className="lg:col-span-9 p-5 sm:p-7 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-mono-tech text-[11px] text-[#14DCC0]">FOR YOU — AI RECOMMENDATIONS</p>
                      <h2 className="text-lg font-semibold text-[#F5F7F6] mt-0.5">
                        Matched to your subjects & skill level
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E1714] border border-white/[0.08] text-xs text-[#94A39C]">
                      <Search className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>{SEED_BOOKS.length} catalog volumes</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {SEED_BOOKS.slice(0, 3).map((b) => (
                      <div
                        key={b.id}
                        className="p-3.5 rounded-xl bg-[#0E1714]/90 border border-white/[0.08] flex flex-col gap-2.5"
                      >
                        <div className="h-28 rounded-lg overflow-hidden">
                          <BookCover
                            src={b.cover_url}
                            title={b.title}
                            author={b.author}
                            category={b.category}
                            className="w-full h-full"
                          />
                        </div>
                        <p className="text-xs font-semibold text-[#F5F7F6] line-clamp-1">{b.title}</p>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#14DCC0]">{b.available_copies} available</span>
                          <span className="flex items-center gap-1 text-[#F5F7F6]">
                            <Star className="w-3 h-3 text-[#10B981] fill-[#10B981]" />
                            {b.average_rating}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 2. Featured Books */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#14DCC0]">Featured Books</p>
              <h2 className="text-2xl sm:text-3xl font-bold mt-2">Essential academic & technical reads</h2>
            </div>
            <Link to="/discover">
              <Button variant="secondary" size="sm">
                Explore All Books
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURED_BOOKS.map((book) => (
              <Link
                key={book.id}
                to={`/books/${book.id}`}
                className="group glass-panel-hover rounded-xl overflow-hidden flex flex-col"
              >
                <div className="h-52">
                  <BookCover
                    src={book.cover_url}
                    title={book.title}
                    author={book.author}
                    category={book.category}
                    className="w-full h-full"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#14DCC0]">
                    {book.category}
                  </span>
                  <h3 className="text-sm font-semibold text-[#F5F7F6] mt-1 line-clamp-2 group-hover:text-[#14DCC0] transition-colors">
                    {book.title}
                  </h3>
                  <p className="text-xs text-[#94A39C] mt-1">{book.author}</p>
                  <div className="mt-auto pt-3 flex items-center justify-between text-xs border-t border-white/[0.06]">
                    <span className="text-[#10B981] font-medium">{book.available_copies} available</span>
                    <span className="flex items-center gap-1 text-[#F5F7F6]">
                      <Star className="w-3.5 h-3.5 text-[#10B981] fill-[#10B981]" />
                      {book.average_rating}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Browse Categories */}
        <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#14DCC0]">Browse Categories</p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Organized across {BOOK_CATEGORIES.length} subjects</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {BOOK_CATEGORIES.map((category) => {
              const count = SEED_BOOKS.filter((b) => b.category === category).length;
              return (
                <Link
                  key={category}
                  to={`/discover?category=${encodeURIComponent(category)}`}
                  className="glass-panel-hover rounded-xl p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-[#F5F7F6]">{category}</p>
                    <p className="text-xs text-[#94A39C] mt-0.5">{count} titles</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#10B981]" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. AI Recommendations */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="glass-panel rounded-2xl p-8 sm:p-12 border border-white/[0.08] grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-5">
              <Badge variant="teal">
                <Cpu className="w-3.5 h-3.5" />
                Gemini AI Engine
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
                Intelligent recommendations grounded in real library holdings.
              </h2>
              <p className="text-sm sm:text-base text-[#94A39C] leading-relaxed">
                Combine your academic department, interests, reading history, and skill level to get
                structured recommendations—with transparent fallback matching if Gemini is offline.
              </p>
              <ul className="space-y-2.5 text-sm text-[#F5F7F6]">
                {[
                  '7 goal-driven modes (Academic, Career, Beginner, Advanced & more)',
                  'Checks live shelf availability before you borrow',
                  'Server-side Edge Function keeps API keys private',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link to="/recommendations" className="inline-block pt-2">
                <Button>
                  Discover With AI
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>

            <div className="bg-[#050807] rounded-xl border border-white/[0.08] p-5 font-mono-tech text-xs space-y-3">
              <div className="flex items-center justify-between text-[#94A39C] pb-2 border-b border-white/[0.08]">
                <span>POST /functions/v1/recommend-books</span>
                <span className="text-[#10B981]">JSON</span>
              </div>
              <pre className="text-[#94A39C] overflow-x-auto leading-relaxed">
{`{
  "mode": "Beginner",
  "subjects": ["Machine Learning", "Python"],
  "recommendations": [
    {
      "title": "Hands-On Machine Learning",
      "difficulty_level": "Beginner",
      "in_catalog": true,
      "available_copies": 6
    }
  ]
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* 5. How BookVerse Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#14DCC0]">How BookVerse Works</p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Simple on the surface, powerful underneath</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="glass-panel rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#14DCC0]" />
                    </div>
                    <span className="font-mono-tech text-xs text-[#94A39C]">{item.step}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#F5F7F6]">{item.title}</h3>
                  <p className="text-sm text-[#94A39C] leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Personalized Learning & 7. Library Management */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-7 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-[#14DCC0]" />
            </div>
            <h3 className="text-xl font-bold">Personalized Learning Paths</h3>
            <p className="text-sm text-[#94A39C] leading-relaxed">
              Generate sequential reading milestones for Python, AI, Machine Learning, or Business, and
              track your progress step by step.
            </p>
            <Link to="/discover?tab=learning-paths" className="inline-flex items-center gap-1.5 text-xs text-[#14DCC0] hover:underline">
              Explore Learning Paths <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="glass-panel rounded-2xl p-7 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center">
              <BookMarked className="w-5 h-5 text-[#14DCC0]" />
            </div>
            <h3 className="text-xl font-bold">Complete Library Management</h3>
            <p className="text-sm text-[#94A39C] leading-relaxed">
              Manage borrow requests, renewals, reservation queues, acquisition requests, and admin
              inventory with atomic server-side operations.
            </p>
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-[#14DCC0] hover:underline">
              Open Student or Admin Portal <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* 8. Reading Insights */}
        <section className="border-y border-white/[0.08] bg-[#0A100E]/60 my-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Catalog Titles', value: `${SEED_BOOKS.length}`, sub: 'Verified academic & general works' },
              { label: 'Total Copies', value: `${TOTAL_COPIES}`, sub: 'Tracked atomically in Supabase' },
              { label: 'Academic Categories', value: `${BOOK_CATEGORIES.length}`, sub: 'STEM, Business, Psychology & Fiction' },
              { label: 'Student Navigation', value: '5 Tabs', sub: 'Focused, beginner-friendly UX' },
            ].map((stat) => (
              <div key={stat.label} className="space-y-1">
                <p className="font-mono-tech text-2xl sm:text-3xl font-bold text-[#14DCC0]">{stat.value}</p>
                <p className="text-sm font-medium text-[#F5F7F6]">{stat.label}</p>
                <p className="text-xs text-[#94A39C]">{stat.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 9. FAQs */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center mb-10">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#14DCC0]">FAQ</p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="glass-panel rounded-xl border border-white/[0.08] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#F5F7F6]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#14DCC0] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-[#94A39C] leading-relaxed border-t border-white/[0.06] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 10. Final CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="glass-panel rounded-2xl p-10 text-center border border-[#10B981]/25 emerald-glow">
            <h2 className="text-2xl sm:text-4xl font-bold">Ready to start reading smarter?</h2>
            <p className="text-[#94A39C] mt-3 max-w-xl mx-auto text-sm sm:text-base">
              Create your student account or launch Demo Mode to explore the full platform.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/signup">
                <Button size="lg">Get Started</Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Login / Demo Mode
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 11. Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0A100E]/80 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Library className="w-4 h-4 text-[#10B981]" />
            <span className="text-sm font-semibold tracking-wider">BOOKVERSE</span>
            <span className="text-xs text-[#94A39C]">— Intelligent Library Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#94A39C]">
            <Link to="/discover" className="hover:text-[#F5F7F6]">
              Discover
            </Link>
            <Link to="/recommendations" className="hover:text-[#F5F7F6]">
              AI
            </Link>
            <Link to="/login" className="hover:text-[#F5F7F6]">
              Login
            </Link>
            <span className="flex items-center gap-1 text-[#10B981]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Supabase RLS Ready
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
