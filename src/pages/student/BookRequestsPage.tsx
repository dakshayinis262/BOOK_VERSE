import React, { useEffect, useState } from 'react';
import { FilePlus2, Send } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { requestService } from '@/services/requests/requestService';
import { formatDate } from '@/utils/format';
import type { BookResourceRequest } from '@/types';

export function BookRequestsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [requests, setRequests] = useState<BookResourceRequest[]>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    requestService.listMyRequests(user.id).then((res) => setRequests(res.data ?? []));
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim() || !author.trim() || !reason.trim()) {
      toast({ type: 'error', title: 'All fields are required' });
      return;
    }
    setSubmitting(true);
    const res = await requestService.submitRequest(user.id, user.full_name, title, author, reason);
    setSubmitting(false);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Request failed', description: res.error ?? undefined });
      return;
    }
    setRequests((prev) => [res.data!, ...prev]);
    setTitle('');
    setAuthor('');
    setReason('');
    toast({ type: 'success', title: 'Book request submitted' });
  };

  return (
    <DashboardLayout
      title="Library Resource Requests"
      subtitle="Suggest new books or textbooks for the library to acquire."
    >
      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4 max-w-3xl">
        <h2 className="text-base font-semibold">Request a New Book</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#94A39C] mb-1.5">Book Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Designing Machine Learning Systems"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A39C] mb-1.5">Author</label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g. Chip Huyen"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-[#94A39C] mb-1.5">Academic Justification</label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain which course, lab, or learning goal this book supports..."
            className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
          />
        </div>
        <Button type="submit" loading={submitting}>
          <Send className="w-4 h-4" />
          Submit Request
        </Button>
      </form>

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Your Submitted Requests</h2>
        {requests.length === 0 ? (
          <EmptyState
            icon={FilePlus2}
            title="No resource requests yet"
            description="Submit a book request above and track its acquisition status here."
          />
        ) : (
          requests.map((req) => (
            <div key={req.id} className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#F5F7F6]">{req.title}</p>
                <p className="text-xs text-[#94A39C]">
                  {req.author} • Requested {formatDate(req.created_at)}
                </p>
                <p className="text-xs text-[#F5F7F6]/85 mt-1">{req.reason}</p>
                {req.admin_note && <p className="text-xs text-[#14DCC0] mt-1">Librarian Note: {req.admin_note}</p>}
              </div>
              <Badge
                variant={
                  req.status === 'acquired' || req.status === 'approved'
                    ? 'emerald'
                    : req.status === 'rejected'
                    ? 'rose'
                    : req.status === 'ordered'
                    ? 'teal'
                    : 'amber'
                }
              >
                {req.status}
              </Badge>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}
