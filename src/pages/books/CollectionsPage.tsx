import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, GraduationCap, Layers } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { bookService } from '@/services/books/bookService';
import { collectionService } from '@/services/collections/collectionService';
import type { Book, BookCollection } from '@/types';

export function CollectionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [collections, setCollections] = useState<BookCollection[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<'all' | 'faculty' | 'saved'>('all');

  useEffect(() => {
    Promise.all([collectionService.listCollections(), bookService.listBooks({})]).then(
      ([cRes, bRes]) => {
        setCollections(cRes.data ?? []);
        setBooks(bRes.data ?? []);
      }
    );
    if (user) {
      setSavedIds(collectionService.getSavedIds(user.id));
    }
  }, [user]);

  const handleToggleSave = (colId: string) => {
    if (!user) return;
    const next = collectionService.toggleSaveCollection(user.id, colId);
    setSavedIds(next);
    toast({
      type: next.includes(colId) ? 'success' : 'info',
      title: next.includes(colId) ? 'Collection saved' : 'Collection removed from saved',
    });
  };

  const visible = collections.filter((c) => {
    if (filter === 'faculty') return c.is_faculty_list;
    if (filter === 'saved') return savedIds.includes(c.id);
    return true;
  });

  return (
    <DashboardLayout
      title="Curated Collections & Faculty Lists"
      subtitle="Explore themed reading lists and course-aligned faculty recommendations."
    >
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: 'All Collections' },
            { key: 'faculty', label: 'Faculty & Course Lists' },
            { key: 'saved', label: 'Saved by Me' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              filter === t.key
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visible.map((col) => {
          const colBooks = col.book_ids
            .map((id) => books.find((b) => b.id === id))
            .filter((b): b is Book => Boolean(b));
          const isSaved = savedIds.includes(col.id);

          return (
            <div key={col.id} className="glass-panel rounded-2xl p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="teal">
                      <Layers className="w-3 h-3" />
                      {col.tag}
                    </Badge>
                    {col.is_faculty_list && (
                      <Badge variant="emerald">
                        <GraduationCap className="w-3 h-3" />
                        {col.course_code || 'Faculty List'}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleSave(col.id)}
                    aria-label="Save collection"
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'text-[#14DCC0] fill-[#14DCC0]' : ''}`} />
                  </Button>
                </div>

                <h2 className="text-lg font-semibold">{col.title}</h2>
                <p className="text-xs text-[#94A39C] leading-relaxed">{col.description}</p>

                <div className="space-y-2 pt-2">
                  {colBooks.map((b) => (
                    <Link
                      key={b.id}
                      to={`/books/${b.id}`}
                      className="block p-2.5 rounded-lg bg-[#050807]/70 border border-white/[0.06] hover:border-[#10B981]/35 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#F5F7F6] truncate">{b.title}</span>
                        <span className="text-[#10B981] font-mono-tech shrink-0">
                          {b.available_copies} avail
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-[#94A39C] pt-2 border-t border-white/[0.06]">
                Curated by {col.created_by}
              </p>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
