'use client';

import React, { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  checkExpiringSubscriptions,
  markExpiredSubscriptions,
} from '@/services/subscriptionNotificationService';

export const SubscriptionService: React.FC = () => {
  const { currentUser } = useAuth();
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      const initialRun = async () => {
        try {
          await markExpiredSubscriptions();
          await checkExpiringSubscriptions();
        } catch (error) {
          console.error('Error in subscription service initial run:', error);
        }
      };

      void initialRun();
      checkIntervalRef.current = setInterval(
        () => {
          void markExpiredSubscriptions().catch((err) =>
            console.error('Error marking expired subscriptions:', err)
          );
          void checkExpiringSubscriptions().catch((err) =>
            console.error('Error checking expiring subscriptions:', err)
          );
        },
        60 * 60 * 1000
      );
    }

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
    };
  }, [currentUser]);

  return null;
};

export default SubscriptionService;
