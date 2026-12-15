'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Ban } from 'lucide-react';
import { toast } from 'sonner';
import {
  getSubscriptionById,
  cancelSubscription,
  getEffectiveEndDate,
} from '@/services/subscriptionService';
import type { Subscription } from '@/types/subscription';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscriptionDetailPage() {
  const params = useParams<{ id: string }>();
  const subId = params.id;
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getSubscriptionById(subId);
      setSub(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load subscription');
    } finally {
      setLoading(false);
    }
  }, [subId]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleCancel = async () => {
    if (!sub) return;
    try {
      await cancelSubscription(sub.id);
      toast.success('Subscription cancelled');
      load();
    } catch (err) {
      console.error(err);
      toast.error('Failed to cancel subscription');
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              nativeButton={false}
              render={<Link href="/subscriptions/manage" />}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">Subscription Detail</h1>
          </div>
          {sub?.status === 'active' && (
            <Button variant="destructive" size="sm" onClick={handleCancel}>
              <Ban className="mr-2 h-4 w-4" />
              Cancel Subscription
            </Button>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-40 w-full" />
            ) : !sub ? (
              <p className="text-sm text-muted-foreground">Subscription not found.</p>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Plan</span>
                  <span className="font-medium">{sub.planName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">User ID</span>
                  <span className="font-mono text-xs">{sub.userId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge>{sub.status}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price</span>
                  <span>{sub.price}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Effective End Date</span>
                  <span>{getEffectiveEndDate(sub).toLocaleDateString()}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
