import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { notificationService } from '@/services/notifications/notificationService';
import { formatDate } from '@/utils/format';
import type { NotificationItem } from '@/types';

export function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (!user) return;
    notificationService.listMyNotifications(user.id).then((res) => setItems(res.data ?? []));
  }, [user]);

  const handleMarkRead = async (id: string) => {
    if (!user) return;
    await notificationService.markAsRead(id, user.id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAll = async () => {
    if (!user) return;
    await notificationService.markAllAsRead(user.id);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const visible = filter === 'unread' ? items.filter((i) => !i.read) : items;

  return (
    <DashboardLayout
      title="Notifications Center"
      subtitle="Stay updated on due dates, borrow approvals, reservations, and recommendations."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              filter === 'all'
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C]'
            }`}
          >
            All ({items.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              filter === 'unread'
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C]'
            }`}
          >
            Unread ({items.filter((i) => !i.read).length})
          </button>
        </div>

        <Button variant="secondary" size="sm" onClick={handleMarkAll}>
          <CheckCheck className="w-3.5 h-3.5" />
          Mark all as read
        </Button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications for borrow approvals, due dates, and reservations will appear here."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.read ? 'border-[#10B981]/35' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#F5F7F6]">{n.title}</span>
                  {!n.read && <Badge variant="emerald">New</Badge>}
                </div>
                <p className="text-xs text-[#94A39C]">{n.message}</p>
                <p className="text-[11px] font-mono-tech text-[#94A39C]/70">{formatDate(n.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.link && (
                  <Link to={n.link}>
                    <Button variant="secondary" size="sm">
                      View
                    </Button>
                  </Link>
                )}
                {!n.read && (
                  <Button variant="ghost" size="sm" onClick={() => handleMarkRead(n.id)}>
                    Mark read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
