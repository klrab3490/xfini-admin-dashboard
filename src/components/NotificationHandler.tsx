'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { onMessage } from 'firebase/messaging';
import { messaging } from '@/firebase/config';
import { initializeMessaging } from '@/services/fcmService';

export const NotificationHandler: React.FC = () => {
  const { currentUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!currentUser || typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'denied') return;

    let unsubscribe: (() => void) | undefined;

    const setup = async () => {
      try {
        await initializeMessaging(currentUser.uid);
        if (messaging && Notification.permission === 'granted') {
          unsubscribe = onMessage(messaging, (payload) => {
            const title = payload.notification?.title || 'New Notification';
            const body = payload.notification?.body || '';
            const link = payload.data?.link;
            toast(title, {
              description: body,
              action: link
                ? {
                    label: 'View',
                    onClick: () => router.push(link),
                  }
                : undefined,
            });
          });
        }
      } catch (err) {
        console.warn('FCM foreground setup skipped:', err);
      }
    };

    void setup();
    return () => {
      unsubscribe?.();
    };
  }, [currentUser, router]);

  return null;
};

export default NotificationHandler;
