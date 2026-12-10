import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, RotateCcw } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { BookCover } from '@/components/books/BookCover';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { borrowingService } from '@/services/borrowing/borrowingService';
import { daysRemaining, formatDate } from '@/utils/format';
import type { BorrowRecord } from '@/types';

type Tab = 'active' | 'pending' | 'returned' | 'overdue';

export function MyBorrowingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [tab, setTab] = useState<Tab>('active');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    borrowingService.getMyBorrowings(user.id).then((res) => {
      setRecords(res.data ?? []);
      setLoading(false);
    });
  }, [user]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const rem = daysRemaining(r.due_date);
      const isOverdue = r.status === 'overdue' || (r.status === 'active' && rem < 0);
      if (tab === 'active') return (r.status === 'active' && rem >= 0) || r.status === 'return_requested';
      if (tab === 'pending') return r.status === 'pending';
      if (tab === 'returned') return r.status === 'returned';
      if (tab === 'overdue') return isOverdue;
      return false;
    });
  }, [records, tab]);

  const counts = useMemo(
    () => ({
      active: records.filter(
        (r) => (r.status === 'active' && daysRemaining(r.due_date) >= 0) || r.status === 'return_requested'
      ).length,
      pending: records.filter((r) => r.status === 'pending').length,
      returned: records.filter((r) => r.status === 'returned').length,
      overdue: records.filter((r) => r.status === 'overdue' || (r.status === 'active' && daysRemaining(r.due_date) < 0))
        .length,
    }),
    [records]
  );

  const handleRequestReturn = async (borrowId: string) => {
    if (!user) return;
    setActionId(borrowId);
    const res = await borrowingService.requestReturn(borrowId, user.id);
    setActionId(null);
    if (res.error) {
      toast({ type: 'error', title: 'Return request failed', description: res.error });
      return;
    }
    setRecords((prev) =>
      prev.map((r) => (r.id === borrowId ? { ...r, status: 'return_requested' } : r))
    );
    toast({
      type: 'success',
      title: 'Return requested',
      description: 'An administrator will verify the physical return and restore catalog stock.',
    });
  };

  return (
    <DashboardLayout
      title="My Borrowings"
      subtitle="Track active loans, pending approvals, return requests, and overdue indicators."
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {(
          [
            { key: 'active', label: 'Active Borrowings' },
            { key: 'pending', label: 'Pending Requests' },
            { key: 'returned', label: 'Returned Books' },
            { key: 'overdue', label: 'Overdue Books' },
          ] as { key: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 ${
              tab === t.key
                ? 'bg-[#10B981]/15 text-[#14DCC0] border border-[#10B981]/30'
                : 'bg-[#0E1714] text-[#94A39C] border border-white/[0.08] hover:text-[#F5F7F6]'
            }`}
          >
            <span>{t.label}</span>
            <span className="font-mono-tech text-[11px] px-1.5 py-0.2 rounded bg-black/30">
              {counts[t.key]}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title={`No ${tab} borrowings`}
          description="Your borrowing records for this category will appear here."
          action={
            <Link to="/discover">
              <Button size="sm">Browse Catalog</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((rec) => {
            const rem = daysRemaining(rec.due_date);
            const isOverdue = rec.status === 'overdue' || (rec.status === 'active' && rem < 0);
            return (
              <div
                key={rec.id}
                className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Link
                    to={`/books/${rec.book_id}`}
                    className="w-16 h-20 rounded-lg overflow-hidden shrink-0"
                  >
                    <BookCover
                      src={rec.book?.cover_url}
                      title={rec.book?.title || 'Book'}
                      author={rec.book?.author || ''}
                      category={rec.book?.category}
                      className="w-full h-full"
                    />
                  </Link>
                  <div className="min-w-0 space-y-1">
                    <Link
                      to={`/books/${rec.book_id}`}
                      className="text-sm font-semibold text-[#F5F7F6] hover:text-[#14DCC0] block truncate"
                    >
                      {rec.book?.title || 'Library Volume'}
                    </Link>
                    <p className="text-xs text-[#94A39C]">{rec.book?.author}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#94A39C] pt-1">
                      <span>Borrowed: {formatDate(rec.borrow_date)}</span>
                      <span>Due: {formatDate(rec.due_date)}</span>
                      {rec.return_date && <span>Returned: {formatDate(rec.return_date)}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
                  {rec.status === 'returned' ? (
                    <Badge variant="emerald">Returned</Badge>
                  ) : rec.status === 'return_requested' ? (
                    <Badge variant="teal">Return Pending Approval</Badge>
                  ) : rec.status === 'pending' ? (
                    <Badge variant="amber">Pending Approval</Badge>
                  ) : isOverdue ? (
                    <Badge variant="rose">Overdue by {Math.abs(rem)}d</Badge>
                  ) : (
                    <Badge variant={rem <= 3 ? 'amber' : 'emerald'}>{rem} days remaining</Badge>
                  )}

                  {(rec.status === 'active' || rec.status === 'overdue') && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={actionId === rec.id}
                      onClick={() => handleRequestReturn(rec.id)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Request Return
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
