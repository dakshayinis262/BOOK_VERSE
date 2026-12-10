import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { AnalyticsOverview, Book, BorrowRecord, ServiceResult } from '@/types';

function computeAnalytics(
  books: Book[],
  borrows: BorrowRecord[],
  studentCount: number,
  categoryFilter?: string
): AnalyticsOverview {
  const filteredBooks =
    categoryFilter && categoryFilter !== 'All' ? books.filter((b) => b.category === categoryFilter) : books;
  const bookIds = new Set(filteredBooks.map((b) => b.id));
  const filteredBorrows =
    categoryFilter && categoryFilter !== 'All'
      ? borrows.filter((b) => bookIds.has(b.book_id))
      : borrows;

  const totalBooks = filteredBooks.reduce((sum, b) => sum + b.total_copies, 0);
  const availableBooks = filteredBooks.reduce((sum, b) => sum + b.available_copies, 0);
  const borrowedBooks = filteredBorrows.filter(
    (b) => b.status === 'active' || b.status === 'return_requested'
  ).length;
  const pendingRequests = filteredBorrows.filter((b) => b.status === 'pending').length;
  const overdueBooks = filteredBorrows.filter((b) => b.status === 'overdue').length;
  const returnedCount = filteredBorrows.filter((b) => b.status === 'returned').length;

  const returnRate =
    filteredBorrows.length > 0 ? Math.round((returnedCount / filteredBorrows.length) * 100) : 0;
  const utilizationRate =
    totalBooks > 0 ? Math.round(((totalBooks - availableBooks) / totalBooks) * 100) : 0;

  const categoryMap = new Map<string, number>();
  for (const b of filteredBooks) {
    categoryMap.set(b.category, (categoryMap.get(b.category) ?? 0) + 1);
  }
  const categoryDistribution = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const subjectMap = new Map<string, number>();
  for (const b of filteredBooks) {
    for (const s of b.subjects) {
      subjectMap.set(s, (subjectMap.get(s) ?? 0) + b.total_reviews);
    }
  }
  const popularSubjects = Array.from(subjectMap.entries())
    .map(([subject, demand]) => ({ subject, demand }))
    .sort((a, b) => b.demand - a.demand)
    .slice(0, 6);

  const popularBooks = [...filteredBooks]
    .sort((a, b) => b.total_reviews - a.total_reviews)
    .slice(0, 6)
    .map((b) => ({
      title: b.title.length > 26 ? `${b.title.slice(0, 24)}…` : b.title,
      borrows: b.total_reviews,
      rating: b.average_rating,
    }));

  const monthNames = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const borrowingTrends = monthNames.map((month, idx) => {
    const activeCount = filteredBorrows.filter((b) => {
      const m = new Date(b.borrow_date).getMonth();
      return m === (idx + 6) % 12;
    }).length;
    const returnCount = filteredBorrows.filter((b) => {
      if (!b.return_date) return false;
      const m = new Date(b.return_date).getMonth();
      return m === (idx + 6) % 12;
    }).length;
    return {
      month,
      borrows: activeCount,
      returns: returnCount,
    };
  });

  return {
    totalBooks,
    availableBooks,
    borrowedBooks,
    registeredStudents: studentCount,
    pendingRequests,
    overdueBooks,
    returnRate,
    utilizationRate,
    borrowingTrends,
    categoryDistribution,
    popularBooks,
    popularSubjects,
  };
}

export const analyticsService = {
  async getOverview(categoryFilter?: string): Promise<ServiceResult<AnalyticsOverview>> {
    if (!isSupabaseConfigured || !supabase) {
      const books = demoStore.getBooks();
      const borrows = demoStore.getBorrows();
      const students = demoStore.getProfiles().filter((p) => p.role === 'student').length;
      return {
        data: computeAnalytics(books, borrows, students, categoryFilter),
        error: null,
        isDemo: true,
      };
    }

    const [booksRes, borrowsRes, studentsRes] = await Promise.all([
      supabase.from('books').select('*'),
      supabase.from('borrowings').select('*'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    ]);

    if (booksRes.error) return { data: null, error: booksRes.error.message, isDemo: false };
    if (borrowsRes.error) return { data: null, error: borrowsRes.error.message, isDemo: false };

    const books = (booksRes.data as Book[]) ?? [];
    const borrows = (borrowsRes.data as BorrowRecord[]) ?? [];
    const studentCount = studentsRes.count ?? 0;

    return {
      data: computeAnalytics(books, borrows, studentCount, categoryFilter),
      error: null,
      isDemo: false,
    };
  },
};
