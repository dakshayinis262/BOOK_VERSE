import { useEffect, useState } from 'react';
import { BellRing, BookmarkCheck, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/contexts/ToastContext';
import { reservationService } from '@/services/reservations/reservationService';
import { formatDate } from '@/utils/format';
import type { BookReservation } from '@/types';

export function AdminReservationsPage() {
  const { toast } = useToast();
  const [reservations, setReservations] = useState<BookReservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reservationService.listAllReservations().then((res) => {
      setReservations(res.data ?? []);
      setLoading(false);
    });
  }, []);

  const handleStatus = async (id: string, status: BookReservation['status']) => {
    const res = await reservationService.updateReservationStatus(id, status);
    if (res.error) {
      toast({ type: 'error', title: 'Update failed', description: res.error });
      return;
    }
    setReservations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast({ type: 'success', title: `Reservation marked ${status}` });
  };

  return (
    <DashboardLayout
      mode="admin"
      title="Book Reservations Queue"
      subtitle="Manage student reservation queues for checked-out books."
    >
      {loading ? (
        <p className="text-sm text-[#94A39C]">Loading reservations...</p>
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={BookmarkCheck}
          title="No reservations in queue"
          description="When students reserve unavailable books, their queue positions will appear here."
        />
      ) : (
        <div className="glass-panel rounded-xl overflow-hidden border border-white/[0.08]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A100E] border-b border-white/[0.08] text-[#94A39C] uppercase font-mono-tech text-[11px]">
                <tr>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Queue</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-[#F5F7F6]">{r.book?.title || r.book_id}</td>
                    <td className="px-4 py-3">
                      <p className="text-[#F5F7F6]">{r.student?.full_name || 'Student'}</p>
                      <p className="text-[#94A39C]">{formatDate(r.created_at)}</p>
                    </td>
                    <td className="px-4 py-3 font-mono-tech text-[#14DCC0]">#{r.queue_position}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          r.status === 'available' || r.status === 'fulfilled'
                            ? 'emerald'
                            : r.status === 'cancelled' || r.status === 'expired'
                            ? 'rose'
                            : 'amber'
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {r.status === 'waiting' && (
                        <>
                          <Button size="sm" onClick={() => handleStatus(r.id, 'available')}>
                            <BellRing className="w-3.5 h-3.5" />
                            Notify Available
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleStatus(r.id, 'expired')}>
                            <X className="w-3.5 h-3.5" />
                            Expire
                          </Button>
                        </>
                      )}
                      {r.status === 'available' && (
                        <Button variant="secondary" size="sm" onClick={() => handleStatus(r.id, 'fulfilled')}>
                          Mark Fulfilled
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
