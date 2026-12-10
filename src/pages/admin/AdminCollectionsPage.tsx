import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { bookService } from '@/services/books/bookService';
import { collectionService } from '@/services/collections/collectionService';
import type { Book, BookCollection } from '@/types';

export function AdminCollectionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [collections, setCollections] = useState<BookCollection[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tag, setTag] = useState('AI & ML');
  const [courseCode, setCourseCode] = useState('');
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([collectionService.listCollections(), bookService.listBooks({})]).then(
      ([cRes, bRes]) => {
        setCollections(cRes.data ?? []);
        setBooks(bRes.data ?? []);
      }
    );
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || selectedBookIds.length === 0) {
      toast({ type: 'error', title: 'Provide a title and select at least one book' });
      return;
    }
    const res = await collectionService.createCollection({
      title: title.trim(),
      description: description.trim() || 'Curated library collection.',
      tag: tag.trim(),
      is_faculty_list: Boolean(courseCode.trim()),
      course_code: courseCode.trim() || undefined,
      book_ids: selectedBookIds,
      is_public: true,
      created_by: user?.full_name || 'Administrator',
    });
    if (res.data) {
      setCollections((prev) => [res.data!, ...prev]);
      setTitle('');
      setDescription('');
      setCourseCode('');
      setSelectedBookIds([]);
      toast({ type: 'success', title: 'Collection created' });
    }
  };

  const handleDelete = async (id: string) => {
    await collectionService.deleteCollection(id);
    setCollections((prev) => prev.filter((c) => c.id !== id));
    toast({ type: 'info', title: 'Collection deleted' });
  };

  return (
    <DashboardLayout
      mode="admin"
      title="Curated Collections & Faculty Lists"
      subtitle="Create themed collections and course-specific reading lists."
    >
      <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold">Create New Collection</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Collection Title"
            className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
          />
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="Tag (e.g. AI & ML)"
            className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
          />
          <input
            type="text"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            placeholder="Course Code (optional, e.g. CS-401)"
            className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
          />
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description..."
          className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
        />
        <div>
          <p className="text-xs text-[#94A39C] mb-2">Select Books ({selectedBookIds.length} selected)</p>
          <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-lg bg-[#050807] border border-white/[0.08]">
            {books.slice(0, 24).map((b) => {
              const checked = selectedBookIds.includes(b.id);
              return (
                <label key={b.id} className="flex items-center gap-2 text-xs text-[#F5F7F6] cursor-pointer p-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedBookIds((prev) =>
                        checked ? prev.filter((id) => id !== b.id) : [...prev, b.id]
                      )
                    }
                  />
                  <span className="truncate">{b.title}</span>
                </label>
              );
            })}
          </div>
        </div>
        <Button type="submit" size="sm">
          <Plus className="w-4 h-4" />
          Create Collection
        </Button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {collections.map((c) => (
          <div key={c.id} className="glass-panel rounded-xl p-5 flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="teal">{c.tag}</Badge>
                {c.course_code && <Badge variant="emerald">{c.course_code}</Badge>}
              </div>
              <h3 className="text-sm font-semibold">{c.title}</h3>
              <p className="text-xs text-[#94A39C]">{c.book_ids.length} books • By {c.created_by}</p>
            </div>
            <button
              onClick={() => handleDelete(c.id)}
              className="text-[#94A39C] hover:text-rose-400 cursor-pointer"
              aria-label="Delete collection"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
