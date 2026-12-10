import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, RotateCcw, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import { adminService } from '@/services/admin/adminService';
import { formatDate } from '@/utils/format';
import type { BorrowRecord } from '@/types';

export function AdminBorrowingsPage({ initialFilter = 'all' }: { initialFilter?: 'all' | 'pending' | 'returns' | 'overdue' }) {
  const { toast } = useToast();
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [filter, setFilter] = useState(initialFilter);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    adminService.listAllBorrowings().then((res) => {
      setRecords(res.data ?? []);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'pending') return records.filter((r) => r.status === 'pending');
    if (filter === 'returns') return records.filter((r) => r.status === 'return_requested' || r.status === 'active');
    if (filter === 'overdue') return records.filter((r) => r.status === 'overdue');
    return records;
  }, [records, filter]);

  const handleApprove = async (id: string) => {
    const res = await adminService.approveBorrow(id);
    if (res.error) {
      toast({ type: 'error', title: 'Action failed', description: res.error });
      return;
    }
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'active' } : r)));
    toast({ type: 'success', title: 'Borrow request approved' });
  };

  const handleReject = async (id: string) => {
    const res = await adminService.rejectBorrow(id);
    if (res.error) {
      toast({ type: 'error', title: 'Action failed', description: res.error });
      return;
    }
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r)));
    toast({ type: 'info', title: 'Borrow request rejected' });
  };

  const handleReturn = async (id: string) => {
    const res = await adminService.processReturn(id);
    if (res.error) {
      toast({ type: 'error', title: 'Return failed', description: res.error });
      return;
    }
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'returned', return_date: new Date().toISOString() } : r
      )
    );
    toast({ type: 'success', title: 'Return processed & stock restored' });
  };

  return (
    <DashboardLayout
      mode="admin"
      title={filter === 'returns' ? 'Returns & Active Loans' : 'Requests & Circulation'}
      subtitle="Approve borrow requests, process returns, and manage reservations & acquisitions."
    >
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        <Link
          to="/admin/requests"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#10B981]/15 border border-[#10B981]/40 text-[#14DCC0]"
        >
          Borrow & Returns
        </Link>
        <Link
          to="/admin/reservations"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]"
        >
          Reservations
        </Link>
        <Link
          to="/admin/book-requests"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]"
        >
          Acquisition Requests
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: 'All Records' },
            { key: 'pending', label: 'Pending Requests' },
            { key: 'returns', label: 'Active & Return Requests' },
            { key: 'overdue', label: 'Overdue' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              filter === t.key
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="glass-panel rounded-xl overflow-hidden border border-white/[0.08]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A100E] border-b border-white/[0.08] text-[#94A39C] uppercase font-mono-tech text-[11px]">
              <tr>
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#94A39C]">
                    Loading circulation records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#94A39C]">
                    No records match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#F5F7F6]">{rec.book?.title || rec.book_id}</p>
                      <p className="text-[#94A39C]">{rec.book?.author}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[#F5F7F6]">{rec.student?.full_name || 'Student'}</p>
                      <p className="text-[#94A39C]">{rec.student?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-[#94A39C]">
                      <p>Borrowed: {formatDate(rec.borrow_date)}</p>
                      <p>Due: {formatDate(rec.due_date)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          rec.status === 'returned'
                            ? 'emerald'
                            : rec.status === 'overdue' || rec.status === 'rejected'
                            ? 'rose'
                            : rec.status === 'pending'
                            ? 'amber'
                            : 'teal'
                        }
                      >
                        {rec.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {rec.status === 'pending' && (
                        <>
                          <Button size="sm" onClick={() => handleApprove(rec.id)}>
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => handleReject(rec.id)}>
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                        </>
                      )}
                      {(rec.status === 'active' || rec.status === 'return_requested' || rec.status === 'overdue') && (
                        <Button variant="secondary" size="sm" onClick={() => handleReturn(rec.id)}>
                          <RotateCcw className="w-3.5 h-3.5" />
                          Process Return
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
