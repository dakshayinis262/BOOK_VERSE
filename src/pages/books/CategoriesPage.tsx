import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { bookService } from '@/services/books/bookService';
import type { Book } from '@/types';

export function CategoriesPage() {
  const [books, setBooks] = useState<Book[]>([]);

  useEffect(() => {
    bookService.listBooks({}).then((res) => setBooks(res.data ?? []));
  }, []);

  return (
    <DashboardLayout
      title="Categories"
      subtitle="Browse books organized by academic department and subject area."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {BOOK_CATEGORIES.map((cat) => {
          const catBooks = books.filter((b) => b.category === cat);
          const available = catBooks.reduce((s, b) => s + b.available_copies, 0);
          return (
            <Link
              key={cat}
              to={`/discover?category=${encodeURIComponent(cat)}`}
              className="glass-panel-hover rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center">
                  <FolderOpen className="w-5 h-5 text-[#14DCC0]" />
                </div>
                <ArrowRight className="w-4 h-4 text-[#94A39C]" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#F5F7F6]">{cat}</h3>
                <p className="text-xs text-[#94A39C] mt-1">
                  {catBooks.length} titles • {available} copies available
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
