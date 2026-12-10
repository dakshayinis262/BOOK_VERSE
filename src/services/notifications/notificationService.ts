import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { NotificationItem, NotificationType, ServiceResult } from '@/types';

export const notificationService = {
  async listMyNotifications(userId: string): Promise<ServiceResult<NotificationItem[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const items = demoStore
        .getNotifications()
        .filter((n) => n.user_id === userId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: items, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as NotificationItem[]) ?? [], error: null, isDemo: false };
  },

  async markAsRead(notificationId: string, userId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const items = demoStore.getNotifications().map((n) =>
        n.id === notificationId && n.user_id === userId ? { ...n, read: true } : n
      );
      demoStore.setNotifications(items);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .eq('user_id', userId);
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async markAllAsRead(userId: string): Promise<ServiceResult<null>> {
    if (!isSupabaseConfigured || !supabase) {
      const items = demoStore.getNotifications().map((n) =>
        n.user_id === userId ? { ...n, read: true } : n
      );
      demoStore.setNotifications(items);
      return { data: null, error: null, isDemo: true };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false);
    return { data: null, error: error?.message ?? null, isDemo: false };
  },

  async pushDemoNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    link?: string
  ): Promise<void> {
    if (isSupabaseConfigured && supabase) return;
    const items = demoStore.getNotifications();
    demoStore.setNotifications([
      {
        id: `notif-${Date.now()}`,
        user_id: userId,
        type,
        title,
        message,
        read: false,
        link,
        created_at: new Date().toISOString(),
      },
      ...items,
    ]);
  },
};
