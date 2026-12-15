'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Clock, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getSubscriptionNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type Notification,
} from '@/services/notificationService';
import { toDate } from '@/utils/dateUtils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const SubscriptionNotificationCenter: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();
  const router = useRouter();

  const fetchNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const list = await getSubscriptionNotifications('admin', 15);
      setNotifications(list);
    } catch (err) {
      console.error('Error fetching subscription notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    void Promise.resolve().then(() => fetchNotifications());
    const interval = setInterval(() => void fetchNotifications(), 60000);
    return () => clearInterval(interval);
  }, [currentUser, fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAll = async () => {
    if (!currentUser) return;
    await markAllNotificationsAsRead(currentUser.uid, 'admin');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClick = async (n: Notification) => {
    if (n.id && !n.read) {
      await markNotificationAsRead(n.id);
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    }
    if (n.subscriptionId) {
      router.push(`/subscriptions/detail/${n.subscriptionId}`);
    } else {
      router.push('/notifications');
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <Badge className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center px-1 text-[10px]">
                {unreadCount}
              </Badge>
            )}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleMarkAll();
                }}
              >
                <CheckCheck className="mr-1 h-3 w-3" />
                Mark all read
              </Button>
            )}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        {loading && notifications.length === 0 ? (
          <div className="p-4 text-center text-xs text-muted-foreground">Loading...</div>
        ) : notifications.length === 0 ? (
          <div className="p-4 text-center text-xs text-muted-foreground">No notifications</div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            {notifications.slice(0, 8).map((n) => {
              const created = toDate(n.timestamp as Date | undefined);
              return (
                <DropdownMenuItem
                  key={n.id}
                  onClick={() => void handleClick(n)}
                  className="flex flex-col items-start gap-1 py-2"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`truncate text-xs ${n.read ? 'font-normal' : 'font-semibold'}`}
                    >
                      {n.title}
                    </span>
                    {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  </div>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>
                  {created && (
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Clock className="h-2.5 w-2.5" />
                      {created.toLocaleDateString()}
                    </span>
                  )}
                </DropdownMenuItem>
              );
            })}
          </div>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => router.push('/notifications')}
          className="justify-center text-xs font-medium text-primary"
        >
          View all notifications
          <ArrowRight className="ml-1 h-3 w-3" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default SubscriptionNotificationCenter;
