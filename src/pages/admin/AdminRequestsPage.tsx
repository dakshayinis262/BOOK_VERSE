import { useEffect, useState } from 'react';
import { BookPlus } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/contexts/ToastContext';
import { requestService } from '@/services/requests/requestService';
import { formatDate } from '@/utils/format';
import type { BookRequestStatus, BookResourceRequest } from '@/types';

export function AdminRequestsPage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<BookResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requestService.listAllRequests().then((res) => {
      setRequests(res.data ?? []);
      setLoading(false);
    });
  }, []);

  const updateStatus = async (id: string, status: BookRequestStatus) => {
    const res = await requestService.updateStatus(id, status);
    if (res.error) {
      toast({ type: 'error', title: 'Update failed', description: res.error });
      return;
    }
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast({ type: 'success', title: `Request marked ${status}` });
  };

  return (
    <DashboardLayout
      mode="admin"
      title="Library Acquisition Requests"
      subtitle="Review student book suggestions and manage acquisition status."
    >
      {loading ? (
        <p className="text-sm text-[#94A39C]">Loading requests...</p>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={BookPlus}
          title="No book requests yet"
          description="Student book acquisition requests will appear here."
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.id}
              className="glass-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#F5F7F6]">{req.title}</span>
                  <Badge variant="teal">{req.status}</Badge>
                </div>
                <p className="text-xs text-[#94A39C]">
                  {req.author} • Requested by {req.student_name || 'Student'} on {formatDate(req.created_at)}
                </p>
                <p className="text-xs text-[#F5F7F6]/85 pt-1">{req.reason}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => updateStatus(req.id, 'approved')}>
                  Approve
                </Button>
                <Button size="sm" variant="secondary" onClick={() => updateStatus(req.id, 'ordered')}>
                  Ordered
                </Button>
                <Button size="sm" onClick={() => updateStatus(req.id, 'acquired')}>
                  Acquired
                </Button>
                <Button size="sm" variant="danger" onClick={() => updateStatus(req.id, 'rejected')}>
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
