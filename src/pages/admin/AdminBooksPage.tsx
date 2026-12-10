import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Edit3, Plus, Search, Trash2, Upload } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { useToast } from '@/contexts/ToastContext';
import { adminService } from '@/services/admin/adminService';
import { bookService } from '@/services/books/bookService';
import type { Book, BookCategory } from '@/types';

const EMPTY_FORM = {
  title: '',
  author: '',
  category: 'Computer Science' as BookCategory,
  subjectsText: '',
  description: '',
  isbn: '',
  published_year: new Date().getFullYear(),
  cover_url: '',
  total_copies: 5,
  available_copies: 5,
  difficulty: 'Intermediate' as 'Beginner' | 'Intermediate' | 'Advanced',
};

export function AdminBooksPage({ openCreateOnMount = false }: { openCreateOnMount?: boolean }) {
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(openCreateOnMount);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState<BookCategory>('Computer Science');

  const loadBooks = async () => {
    setLoading(true);
    const res = await bookService.listBooks({});
    setBooks(res.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    void loadBooks();
  }, []);

  useEffect(() => {
    if (openCreateOnMount) {
      setEditingBook(null);
      setForm(EMPTY_FORM);
      setModalOpen(true);
    }
  }, [openCreateOnMount]);

  const filtered = useMemo(() => {
    return books.filter((b) => {
      const matchCat = category === 'All' || b.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.isbn && b.isbn.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [books, search, category]);

  const openEdit = (b: Book) => {
    setEditingBook(b);
    setForm({
      title: b.title,
      author: b.author,
      category: b.category,
      subjectsText: b.subjects.join(', '),
      description: b.description,
      isbn: b.isbn || '',
      published_year: b.published_year,
      cover_url: b.cover_url,
      total_copies: b.total_copies,
      available_copies: b.available_copies,
      difficulty: b.difficulty || 'Intermediate',
    });
    setModalOpen(true);
  };

  const openAdd = () => {
    setEditingBook(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.author.trim()) {
      toast({ type: 'error', title: 'Title and author are required' });
      return;
    }
    if (form.available_copies > form.total_copies) {
      toast({ type: 'error', title: 'Available copies cannot exceed total copies' });
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      category: form.category,
      subjects: form.subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: form.description.trim(),
      isbn: form.isbn.trim() || undefined,
      published_year: Number(form.published_year) || 2024,
      cover_url: form.cover_url.trim(),
      total_copies: Number(form.total_copies),
      available_copies: Number(form.available_copies),
      difficulty: form.difficulty,
    };

    if (editingBook) {
      const res = await adminService.updateBook(editingBook.id, payload);
      setSaving(false);
      if (res.error) {
        toast({ type: 'error', title: 'Update failed', description: res.error });
        return;
      }
      setBooks((prev) => prev.map((b) => (b.id === editingBook.id ? res.data! : b)));
      toast({ type: 'success', title: 'Book updated' });
    } else {
      const res = await adminService.createBook(payload);
      setSaving(false);
      if (res.error) {
        toast({ type: 'error', title: 'Create failed', description: res.error });
        return;
      }
      setBooks((prev) => [res.data!, ...prev]);
      toast({ type: 'success', title: 'Book added to catalog' });
    }
    setModalOpen(false);
  };

  const handleDelete = async (bookId: string) => {
    const res = await adminService.deleteBook(bookId);
    if (res.error) {
      toast({ type: 'error', title: 'Delete failed', description: res.error });
      return;
    }
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    toast({ type: 'info', title: 'Book removed from catalog' });
  };

  const handleExportCsv = () => {
    const header = ['Title', 'Author', 'Category', 'ISBN', 'Published Year', 'Total Copies', 'Available Copies', 'Rating'];
    const rows = filtered.map((b) => [
      `"${b.title.replace(/"/g, '""')}"`,
      `"${b.author.replace(/"/g, '""')}"`,
      `"${b.category}"`,
      `"${b.isbn || ''}"`,
      b.published_year,
      b.total_copies,
      b.available_copies,
      b.average_rating,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bookverse-catalog.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ type: 'success', title: 'Catalog exported as CSV' });
  };

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    const res = await adminService.uploadCover(file);
    setUploadingCover(false);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Upload failed', description: res.error ?? undefined });
      return;
    }
    setForm((prev) => ({ ...prev, cover_url: res.data! }));
    toast({
      type: 'success',
      title: res.isDemo ? 'Cover preview loaded (Demo Mode)' : 'Cover uploaded to Supabase Storage',
    });
  };

  const handleBulkCategoryApply = async () => {
    if (selectedIds.length === 0) return;
    await Promise.all(selectedIds.map((id) => adminService.updateBook(id, { category: bulkCategory })));
    setBooks((prev) => prev.map((b) => (selectedIds.includes(b.id) ? { ...b, category: bulkCategory } : b)));
    toast({ type: 'success', title: `Updated ${selectedIds.length} books to ${bulkCategory}` });
    setSelectedIds([]);
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      toast({ type: 'error', title: 'CSV must contain a header row and at least one book' });
      return;
    }
    let imported = 0;
    for (const line of lines.slice(1, 25)) {
      const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      if (!cols[0] || !cols[1]) continue;
      const copies = Math.max(1, Number(cols[3]) || 3);
      const res = await adminService.createBook({
        title: cols[0],
        author: cols[1],
        category: (BOOK_CATEGORIES.includes(cols[2] as BookCategory)
          ? cols[2]
          : 'Computer Science') as BookCategory,
        subjects: [],
        description: 'Imported via CSV.',
        published_year: 2024,
        cover_url: '',
        total_copies: copies,
        available_copies: copies,
        difficulty: 'Intermediate',
      });
      if (res.data) {
        imported += 1;
        setBooks((prev) => [res.data!, ...prev]);
      }
    }
    toast({ type: 'success', title: `Imported ${imported} books from CSV` });
  };

  return (
    <DashboardLayout
      mode="admin"
      title="Catalog Management"
      subtitle="Manage books, categories, collections, and copy inventory."
    >
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        <Link
          to="/admin/books"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#10B981]/15 border border-[#10B981]/40 text-[#14DCC0]"
        >
          Books ({books.length})
        </Link>
        <Link
          to="/admin/categories"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]"
        >
          Categories
        </Link>
        <Link
          to="/admin/collections"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]"
        >
          Collections
        </Link>
      </div>
      <div className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
        <div className="flex flex-1 gap-3 flex-col sm:flex-row">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, ISBN..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
          >
            <option value="All">All Categories</option>
            {BOOK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1714] border border-white/[0.1] text-xs text-[#F5F7F6] hover:border-[#10B981]/40 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#14DCC0]" />
            <span>Import CSV</span>
            <input type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="hidden" />
          </label>
          <Button variant="secondary" onClick={handleExportCsv} size="sm">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <Button onClick={openAdd} size="sm">
            <Plus className="w-4 h-4" />
            Add Book
          </Button>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="glass-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 border border-[#10B981]/30">
          <span className="text-xs text-[#14DCC0] font-medium">{selectedIds.length} books selected</span>
          <div className="flex items-center gap-2">
            <select
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value as BookCategory)}
              className="px-2.5 py-1.5 rounded bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
            >
              {BOOK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Button size="sm" onClick={handleBulkCategoryApply}>
              Apply Category
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <div className="glass-panel rounded-xl overflow-hidden border border-white/[0.08]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A100E] border-b border-white/[0.08] text-[#94A39C] uppercase font-mono-tech text-[11px]">
              <tr>
                <th className="px-4 py-3 w-8"></th>
                <th className="px-4 py-3">Title & Author</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#94A39C]">
                    Loading catalog...
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(b.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(b.id) ? prev.filter((id) => id !== b.id) : [...prev, b.id]
                          )
                        }
                        aria-label={`Select ${b.title}`}
                        className="accent-[#10B981]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#F5F7F6]">{b.title}</p>
                      <p className="text-[#94A39C]">{b.author}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{b.category}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono-tech">
                      <span className={b.available_copies > 0 ? 'text-[#10B981]' : 'text-rose-400'}>
                        {b.available_copies}
                      </span>{' '}
                      / {b.total_copies}
                    </td>
                    <td className="px-4 py-3 font-mono-tech">{b.average_rating.toFixed(1)} ★</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => openEdit(b)}
                        className="p-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[#94A39C] hover:text-[#14DCC0] cursor-pointer"
                        aria-label="Edit book"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="p-1.5 rounded-md bg-white/[0.04] hover:bg-rose-500/15 text-[#94A39C] hover:text-rose-400 cursor-pointer"
                        aria-label="Delete book"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBook ? 'Edit Book' : 'Add New Book'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Author</label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as BookCategory })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              >
                {BOOK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) =>
                  setForm({ ...form, difficulty: e.target.value as 'Beginner' | 'Intermediate' | 'Advanced' })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Total Copies</label>
              <input
                type="number"
                min={0}
                value={form.total_copies}
                onChange={(e) => setForm({ ...form, total_copies: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Available Copies</label>
              <input
                type="number"
                min={0}
                value={form.available_copies}
                onChange={(e) => setForm({ ...form, available_copies: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">ISBN (optional)</label>
              <input
                type="text"
                value={form.isbn}
                onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A39C] mb-1">Published Year</label>
              <input
                type="number"
                value={form.published_year}
                onChange={(e) => setForm({ ...form, published_year: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#94A39C] mb-1">Subjects (comma separated)</label>
            <input
              type="text"
              value={form.subjectsText}
              onChange={(e) => setForm({ ...form, subjectsText: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#94A39C] mb-1">Cover Image (URL or Upload ≤ 2MB)</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.cover_url}
                onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
                placeholder="https://..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0E1714] border border-white/[0.1] text-xs text-[#14DCC0] hover:border-[#10B981]/40 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingCover ? 'Uploading...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCoverFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#94A39C] mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-xs text-[#F5F7F6]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingBook ? 'Save Changes' : 'Create Book'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
