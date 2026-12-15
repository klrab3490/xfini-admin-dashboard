'use client';

import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { NotificationHandler } from '@/components/NotificationHandler';
import { SubscriptionService } from '@/components/SubscriptionService';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <ProtectedRoute>
        <NotificationHandler />
        <SubscriptionService />
        <AppShell>{children}</AppShell>
      </ProtectedRoute>
    </Suspense>
  );
}
