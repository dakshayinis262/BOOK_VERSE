import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { adminService } from '@/services/admin/adminService';
import { formatDate } from '@/utils/format';
import type { BorrowRecord, UserProfile } from '@/types';

export function AdminStudentsPage() {
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminService.listStudents(), adminService.listAllBorrowings()]).then(
      ([sRes, bRes]) => {
        setStudents(sRes.data ?? []);
        setBorrows(bRes.data ?? []);
        setLoading(false);
      }
    );
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department && s.department.toLowerCase().includes(q))
    );
  }, [students, search]);

  return (
    <DashboardLayout
      mode="admin"
      title="Users & Reviews"
      subtitle="View registered students, active borrowings, overdue indicators, and reader reviews."
    >
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        <Link
          to="/admin/students"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#10B981]/15 border border-[#10B981]/40 text-[#14DCC0]"
        >
          Students ({students.length})
        </Link>
        <Link
          to="/admin/reviews"
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]"
        >
          Reader Reviews
        </Link>
      </div>
      <div className="glass-panel rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, email, or department..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
          />
        </div>
      </div>

      <div className="glass-panel rounded-xl overflow-hidden border border-white/[0.08]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A100E] border-b border-white/[0.08] text-[#94A39C] uppercase font-mono-tech text-[11px]">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Department & Year</th>
                <th className="px-4 py-3">Active Loans</th>
                <th className="px-4 py-3">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#94A39C]">
                    Loading students...
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const sBorrows = borrows.filter((b) => b.user_id === s.id);
                  const activeCount = sBorrows.filter((b) => b.status === 'active').length;
                  const overdueCount = sBorrows.filter((b) => b.status === 'overdue').length;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedStudent(s)}
                      className="hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#F5F7F6]">{s.full_name}</p>
                        <p className="text-[#94A39C]">{s.email}</p>
                      </td>
                      <td className="px-4 py-3 text-[#94A39C]">
                        {s.department || '—'} • {s.academic_year || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono-tech">{activeCount}</td>
                      <td className="px-4 py-3">
                        <Badge variant={overdueCount > 0 ? 'rose' : 'emerald'}>
                          {overdueCount > 0 ? `${overdueCount} Overdue` : 'Clear'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.full_name || 'Student Insights'}
        description={`${selectedStudent?.department || 'Department'} • ${selectedStudent?.academic_year || ''}`}
      >
        {selectedStudent && (
          <div className="space-y-3 text-xs">
            {borrows.filter((b) => b.user_id === selectedStudent.id).length === 0 ? (
              <p className="text-[#94A39C]">No borrowing records for this student yet.</p>
            ) : (
              borrows
                .filter((b) => b.user_id === selectedStudent.id)
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-lg bg-[#050807] border border-white/[0.08] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-medium text-[#F5F7F6]">{b.book?.title || b.book_id}</p>
                      <p className="text-[#94A39C]">Due {formatDate(b.due_date)}</p>
                    </div>
                    <Badge variant={b.status === 'overdue' ? 'rose' : 'emerald'}>{b.status}</Badge>
                  </div>
                ))
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
